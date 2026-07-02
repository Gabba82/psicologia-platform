async function loadPosts() {
  const posts = await fetch('/api/posts').then(r => r.json());
  const container = document.getElementById('postsList');
  container.innerHTML = posts.map(post => `
    <article class="card">
      <h3>${post.title}</h3>
      <p>${post.excerpt}</p>
      <a href="/blog/${post.slug}">Leer más</a>
    </article>
  `).join('');
}

loadPosts();
