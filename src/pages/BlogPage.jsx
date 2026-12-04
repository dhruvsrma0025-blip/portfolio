import Header from "../components/Header";
import BlogCard from "../components/BlogCard";
import { usePortfolio } from "../context/PortfolioContext";
import { blogPosts } from "../data/blogs";
import { normalizeBlog } from "../lib/blogPost";

export default function BlogPage() {
  const { profile, blogs } = usePortfolio();

  // API-provided blogs (admin-published) win; otherwise the local `src/data/blogs.js`.
  const posts = (Array.isArray(blogs) && blogs.length ? blogs : blogPosts).map(normalizeBlog);

  return (
    <main className="relative" id="top">
      <Header />

      <section className="pf-blog">
        <div className="pf-blog-inner">
          <p className="pf-blog-kicker">blog</p>
          <h1 className="pf-blog-title">Blog</h1>
          <p className="pf-blog-intro">
            Notes, updates and writing from {profile?.name || "me"}.
          </p>

          {posts.length ? (
            <div className="pf-blog-grid">
              {posts.map((post, index) => (
                <BlogCard key={post.href || post.slug || post.title || index} post={post} />
              ))}
            </div>
          ) : (
            <div className="pf-blog-empty" role="status">
              <p>No blog posts yet.</p>
              <p>Add your first blog in the admin panel, or add cards to <code>blogPosts</code> in <code>src/data/blogs.js</code>.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
