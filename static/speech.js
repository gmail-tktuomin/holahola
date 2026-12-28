// Reads Spanish aloud with the speech synthesis of the browser. The listen
// buttons (.say) stay hidden when the device has no Spanish voice.
const Speech = (() => {
    const synth = window.speechSynthesis;
    const NOVELTY = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/;
    let voice = null;

    const findVoice = () => {
        const spanish = synth.getVoices().filter(v => /^es\b/i.test(v.lang.replace('_', '-')));
        // The content is Spanish of Spain, so prefer that accent. macOS also
        // lists novelty voices, which are used only when nothing else is there.
        const score = v => (/^es[-_]ES/i.test(v.lang) ? 1 : 0) + (NOVELTY.test(v.name) ? 0 : 2);
        voice = spanish.sort((a, b) => score(b) - score(a))[0] || null;
        document.documentElement.classList.toggle('can-speak', !!voice);
    };

    const say = text => {
        if (!voice) return;
        // Alternatives and arrows are read as pauses, notes in parentheses are skipped.
        const clean = text.replace(/\([^)]*\)/g, '').replace(/\s*[\/→]\s*/g, ', ').replace(/…/g, '');
        const speech = new SpeechSynthesisUtterance(clean);
        speech.voice = voice;
        speech.lang = voice.lang;
        speech.rate = 0.9;
        synth.cancel();
        synth.speak(speech);
    };

    if (synth) {
        findVoice();
        // Browsers may load the voices only after the page.
        synth.addEventListener?.('voiceschanged', findVoice);
    }
    document.addEventListener('click', e => {
        const button = e.target.closest('[data-say]');
        if (button) say(button.dataset.say);
    });
    return { say };
})();
