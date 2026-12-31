// Reads Spanish aloud. There are two voices, chosen in the footer: "holahola" is
// recorded in advance to audio/ by make_audio.py and sounds the same everywhere,
// "device" is the best Spanish voice of the visitor's own device.
const Speech = (() => {
    // Alternatives, arrows and signs are read as pauses, notes are skipped.
    // make_audio.py has the same rule, and tests/test_site.py compares the two.
    const clean = text => text.normalize('NFC').replace(/\([^)]*\)/g, '')
        .replace(/\s*= (myöntö|kielto).*/, '').replace(/\.?\s*[/→=+]\s*/g, ', ').replace(/…/g, '').replace(/\s+/g, ' ').trim();

    // The name of the audio file: the 32-bit FNV-1a hash of the text.
    const fileName = text => {
        let hash = 0x811c9dc5;
        for (const byte of new TextEncoder().encode(clean(text))) {
            hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
        }
        return `${hash.toString(16).padStart(8, '0')}.m4a`;
    };
    if (typeof document === 'undefined') return { clean, fileName }; // in tests

    /* The voice of the device */

    const synth = window.speechSynthesis;
    const NOVELTY = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/;

    // The content is Spanish of Spain. American Spanish (es-US) comes last, since
    // it sounds the most foreign here. Downloaded high-quality voices win over the
    // basic one, and macOS novelty voices are used only when nothing else is there.
    const score = v => {
        const lang = v.lang.replace('_', '-').toLowerCase();
        return (NOVELTY.test(v.name) ? 0 : 100)
            + (lang === 'es-es' ? 20 : lang === 'es-us' ? 0 : 10)
            + (/premium|enhanced|natural|neural/i.test(`${v.name} ${v.voiceURI}`) ? 5 : 0);
    };
    const findVoice = () => synth?.getVoices()
        .filter(v => /^es\b/i.test(v.lang.replace('_', '-')))
        .sort((a, b) => score(b) - score(a))[0];

    const sayWithDevice = text => {
        // Look the voice up every time: browsers ignore one from an outdated list
        // and read the text with the default voice, which may be English.
        const voice = findVoice();
        if (!voice) return;
        const speech = new SpeechSynthesisUtterance(clean(text));
        speech.voice = voice;
        speech.lang = voice.lang.replace('_', '-');
        speech.rate = 0.9;
        synth.speak(speech);
    };

    /* The recorded voice */

    const FOLDER = new URL('audio/', document.currentScript.src);
    const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
    const player = new Audio();
    let unlocked = false;
    let latest = 0;

    const sayWithRecording = async (text, turn) => {
        if (!unlocked) {
            // Safari lets the player start after the download only if it has been
            // started once directly by a tap.
            unlocked = true;
            player.src = SILENCE;
            player.play().catch(() => {});
        }
        // Download the whole clip first: Safari cannot stream audio from a host
        // without range requests, such as Cloudflare Workers.
        const response = await fetch(new URL(fileName(text), FOLDER));
        if (!response.ok) throw new Error(`audio: ${response.status}`);
        const clip = await response.blob();
        if (turn !== latest) return; // another clip was started meanwhile
        if (player.src.startsWith('blob:')) URL.revokeObjectURL(player.src);
        player.src = URL.createObjectURL(clip);
        await player.play();
    };

    /* The choice */

    let choice = 'holahola';
    try {
        choice = localStorage.getItem('holahola-voice') ?? choice;
    } catch { /* Storage is blocked: use the default. */ }
    const useDevice = () => choice === 'device' && !!findVoice();

    const say = async text => {
        const turn = ++latest;
        player.pause();
        synth?.cancel();
        if (useDevice()) {
            sayWithDevice(text);
            return;
        }
        try {
            await sayWithRecording(text, turn);
        } catch (error) {
            // Interrupted by the next clip, or a missing file or no connection.
            if (turn === latest && error.name !== 'AbortError') sayWithDevice(text);
        }
    };

    const picker = document.querySelector('#voice');
    const update = () => {
        const voice = findVoice();
        picker.closest('label').hidden = !voice; // nothing to choose from
        if (voice) picker.options[1].text = `${voice.name.replace(/\s*\(.*/, '')} (laitteen ääni)`;
        picker.value = useDevice() ? 'device' : 'holahola';
    };
    if (picker) {
        update();
        // Browsers may load the voices only after the page.
        synth?.addEventListener?.('voiceschanged', update);
        // Arrow keys in the menu must not mark the flashcard on the page.
        picker.addEventListener('keydown', e => e.stopPropagation());
        picker.addEventListener('change', () => {
            choice = picker.value;
            try {
                localStorage.setItem('holahola-voice', choice);
            } catch { /* Used until the page is closed. */ }
            say('¡Hola! ¿Qué tal?');
        });
    }
    document.addEventListener('click', e => {
        const button = e.target.closest('[data-say]');
        if (button) say(button.dataset.say);
    });
    return { say };
})();

if (typeof module !== 'undefined') module.exports = Speech;
