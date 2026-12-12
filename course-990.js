(() => {
  // 990 코스: 스테이지마다 새 표현 3라운드 + 900 새 표현 3라운드 + 800 새 표현 3라운드 + 700 마지막 1라운드 복습.
  window.RALLY_990_STAGES = window.RALLY_990_CONTENT.map(([title, en, icon, color, source], stage) => {
    const audioBank = stage + 31;
    const introduced = source.trim().split(/\n\n/).map((block, index) => {
      const [label, ...entries] = block.split('\n');
      const words = entries.map((entry, wordIndex) => {
        const [en, ko, example, translation, visual, pos] = entry.split('|');
        return { en, ko, example, translation, visual, pos, audioId: `${audioBank}-${index + 1}-${wordIndex + 1}` };
      });
      return { label, words };
    });
    const reviewOf = round => ({ label: round.label, words: round.words.map(word => ({ ...word, audioId: word.audioId || word.id })) });
    const newRounds = stages => stages[stage].rounds.filter(round => round.isNew).map(reviewOf);
    const review700 = window.RALLY_STAGES[stage].rounds.slice(-1).map(reviewOf);
    return {
      title, en, icon, color, course: '990', audioBank, number: stage + 1,
      rounds: [...introduced, ...newRounds(window.RALLY_900_STAGES), ...newRounds(window.RALLY_800_STAGES), ...review700].map((round, index) => ({
        ...round, index, stage, course: '990', isNew: index < introduced.length,
        id: `${audioBank}-${index + 1}`,
        words: round.words.map((word, wordIndex) => ({
          ...word, course: '990', stage, id: `${audioBank}-${index + 1}-${wordIndex + 1}`,
        })),
      })),
    };
  });
})();
