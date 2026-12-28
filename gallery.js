// Product photos: picking a thumbnail shows it large. Without this script
// each thumbnail is still a link to its photo.
{
  const shot = document.getElementById("shot");
  const thumbs = document.querySelector(".thumbs");
  thumbs.addEventListener("click", e => {
    const link = e.target.closest("a");
    if (!link) return;
    e.preventDefault();
    shot.src = link.getAttribute("href");
    shot.alt = link.dataset.alt;
    for (const a of thumbs.children) a.toggleAttribute("aria-current", false);
    link.setAttribute("aria-current", "true");
  });
}
