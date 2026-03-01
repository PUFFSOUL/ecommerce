import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import { Calendar, User, ArrowLeft } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { apiCall } from '../../lib/supabase';

export default function BlogDetail() {
  const { slug } = useParams();
  const [blog, setBlog] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function loadBlog() {
      try {
        const data = await apiCall(`/blogs/${slug}`);
        setBlog(data);
      } catch (error) {
        console.error('Failed to load blog:', error);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    
    loadBlog();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F2EFEA] flex items-center justify-center">
        <div className="text-[#C8A97E] text-xl font-bold">Loading chronicle...</div>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="min-h-screen bg-[#F2EFEA] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-[#2B2B2B] mb-4">Chronicle Not Found</h1>
          <Link to="/blogs" className="text-[#C8A97E] hover:underline">
            ← Back to Chronicles
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2EFEA] py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Link
          to="/blogs"
          className="inline-flex items-center space-x-2 text-[#C8A97E] hover:text-[#a88b68] transition mb-8 font-semibold"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Chronicles</span>
        </Link>

        {/* Blog Header */}
        <article className="bg-white rounded-3xl overflow-hidden border-2 border-[#7C9A87]/20 shadow-xl">
          {/* Featured Image */}
          {blog.image && (
            <div className="relative h-96 overflow-hidden">
              <ImageWithFallback
                src={blog.image}
                alt={blog.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Content */}
          <div className="p-8 md:p-12">
            {/* Meta */}
            <div className="flex items-center space-x-6 text-sm text-[#7C9A87] mb-6">
              <span className="flex items-center space-x-2">
                <Calendar className="w-5 h-5" />
                <span>{new Date(blog.createdAt).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}</span>
              </span>
              <span className="flex items-center space-x-2">
                <User className="w-5 h-5" />
                <span>{blog.author}</span>
              </span>
            </div>

            {/* Title */}
            <h1 className="text-4xl md:text-5xl font-bold text-[#2B2B2B] mb-6">
              {blog.title}
            </h1>

            {/* Excerpt */}
            <p className="text-xl text-[#C8A97E] mb-8 leading-relaxed font-medium">
              {blog.excerpt}
            </p>

            {/* Content */}
            <div className="prose max-w-none">
              <div 
                className="text-[#1E3A34] leading-relaxed whitespace-pre-wrap text-lg"
                style={{ lineHeight: '1.8' }}
              >
                {blog.content}
              </div>
            </div>
          </div>
        </article>

        {/* Related/More Blogs CTA */}
        <div className="mt-12 text-center">
          <Link
            to="/blogs"
            className="inline-block bg-gradient-to-r from-[#C8A97E] to-[#7C9A87] text-white px-10 py-4 rounded-full font-bold text-lg hover:shadow-xl transition-all hover:scale-105"
          >
            Read More Chronicles
          </Link>
        </div>
      </div>
    </div>
  );
}