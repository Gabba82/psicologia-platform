async function loadArticle() {
  const slug = window.location.pathname.split('/').filter(Boolean).pop();
  const post = await fetch(`/api/posts/${slug}`).then(r => r.json());
  const container = document.getElementById('articleContent');
  container.innerHTML = `
    <h1>${post.title}</h1>
    <p>${post.content}</p>
  `;
}

loadArticle();
