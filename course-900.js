(() => {
  // 900 코스: 스테이지마다 새 표현 3라운드 + 800 새 표현 복습 3라운드 + 700 뒤쪽 4라운드 복습.
  window.RALLY_900_STAGES = window.RALLY_900_CONTENT.map(([title, en, icon, color, source], stage) => {
    const audioBank = stage + 21;
    const introduced = source.trim().split(/\n\n/).map((block, index) => {
      const [label, ...entries] = block.split('\n');
      const words = entries.map((entry, wordIndex) => {
        const [en, ko, example, translation, visual, pos] = entry.split('|');
        return { en, ko, example, translation, visual, pos, audioId: `${audioBank}-${index + 1}-${wordIndex + 1}` };
      });
      return { label, words };
    });
    const reviewOf = round => ({ label: round.label, words: round.words.map(word => ({ ...word, audioId: word.audioId || word.id })) });
    const review800 = window.RALLY_800_STAGES[stage].rounds.filter(round => round.isNew).map(reviewOf);
    const review700 = window.RALLY_STAGES[stage].rounds.slice(-4).map(reviewOf);
    return {
      title, en, icon, color, course: '900', audioBank, number: stage + 1,
      rounds: [...introduced, ...review800, ...review700].map((round, index) => ({
        ...round, index, stage, course: '900', isNew: index < introduced.length,
        id: `${audioBank}-${index + 1}`,
        words: round.words.map((word, wordIndex) => ({
          ...word, course: '900', stage, id: `${audioBank}-${index + 1}-${wordIndex + 1}`,
        })),
      })),
    };
  });
})();
