// The journal's scoring table: six parts, 1 to 5 each, graded out of 30.
const form = document.getElementById("score");
const PARTS = 6;
const GRADES = [[26, "A, excellent"], [20, "B, good"], [14, "C, average"], [0, "Needs improvement"]];

function tally() {
  const scores = [...form.querySelectorAll("input:checked")].map(input => Number(input.value));
  const total = scores.reduce((sum, score) => sum + score, 0);
  const left = PARTS - scores.length;
  document.getElementById("total").textContent = scores.length ? total : "\u00a0";
  document.getElementById("grade").textContent =
    left === 0 ? GRADES.find(([from]) => total >= from)[1] : scores.length ? `${left} to go` : "";
}
form.addEventListener("change", tally);
form.addEventListener("submit", event => event.preventDefault());
tally(); // a reload can bring earlier picks back
