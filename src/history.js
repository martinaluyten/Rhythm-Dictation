// ===== PREVIOUS EXERCISES =====
export function history(button) {
  const past = [];
  button.disabled = true;
  return {
    keep(exercise) {
      past.push(exercise);
      if (past.length > 20) past.shift();
      button.disabled = false;
    },
    back() {
      const exercise = past.pop();
      button.disabled = !past.length;
      return exercise;
    },
  };
}
