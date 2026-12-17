const forms = new Intl.PluralRules("ru");
export function pointsLabel(score: number) {
  const form = forms.select(score);
  return (
    score + " " + (form === "one" ? "очко" : form === "few" ? "очка" : "очков")
  );
}
