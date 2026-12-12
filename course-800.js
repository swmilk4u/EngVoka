(() => {
  window.RALLY_800_STAGES = window.RALLY_ADVANCED_CONTENT.map(([title, en, icon, color, source], stage) => {
    const audioBank = stage + 11;
    const introduced = source.trim().split(/\n\n/).map((block, index) => {
      const [label, ...entries] = block.split('\n');
      const words = entries.map((entry, wordIndex) => {
        const [en, ko, example, translation, visual] = entry.split('|');
        return { en, ko, example, translation, visual, audioId: `${audioBank}-${index + 1}-${wordIndex + 1}` };
      });
      return { label, words };
    });
    const review = window.RALLY_STAGES[stage].rounds.slice(introduced.length).map(round => ({
      label: round.label,
      words: round.words.map(word => ({ ...word, audioId: word.id })),
    }));
    return {
      title, en, icon, color, course: '800', audioBank, number: stage + 1,
      rounds: [...introduced, ...review].map((round, index) => ({
        ...round, index, stage, course: '800', isNew: index < introduced.length,
        id: `${audioBank}-${index + 1}`,
        words: round.words.map((word, wordIndex) => ({
          ...word, course: '800', stage, id: `${audioBank}-${index + 1}-${wordIndex + 1}`,
        })),
      })),
    };
  });
})();
