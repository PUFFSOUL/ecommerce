import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Calendar, User, BookOpen } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { apiCall } from '../../lib/supabase';
import { toast } from 'sonner';
import { motion } from 'motion/react';

export default function Blogs() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoveredBlog, setHoveredBlog] = useState<string | null>(null);

  useEffect(() => {
    loadBlogs();
  }, []);

  async function loadBlogs() {
    try {
      const data = await apiCall('/blogs');
      // Filter published blogs only
      const publishedBlogs = data.filter((blog: any) => blog.status === 'published');
      setBlogs(publishedBlogs);
    } catch (error) {
      console.error('Failed to load blogs:', error);
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F2EFEA] flex items-center justify-center">
        <div className="text-[#C8A97E] text-xl font-bold">Loading chronicles...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2EFEA] py-16 px-4">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="flex items-center justify-center gap-4 mb-4">
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <BookOpen className="w-12 h-12 text-[#C8A97E]" />
            </motion.div>
            <h1 className="text-5xl md:text-7xl font-bold text-[#2B2B2B]">
              Puff Soul <span className="text-[#C8A97E]">Chronicle</span>
            </h1>
          </div>
          <p className="text-[#1E3A34] text-xl font-medium">Stories, tips, and insights from our community</p>
        </motion.div>

        {blogs.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20"
          >
            <div className="bg-white rounded-3xl p-12 border-2 border-[#7C9A87]/20 max-w-md mx-auto shadow-lg">
              <BookOpen className="w-16 h-16 text-[#C8A97E] mx-auto mb-4" />
              <h3 className="text-[#2B2B2B] text-3xl font-bold mb-2">Chronicles Coming Soon</h3>
              <p className="text-[#7C9A87] text-lg">Check back for exciting stories and insights!</p>
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {blogs.map((post, index) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -10 }}
                onMouseEnter={() => setHoveredBlog(post.id)}
                onMouseLeave={() => setHoveredBlog(null)}
              >
                <Link
                  to={`/blogs/${post.slug}`}
                  className="block bg-white rounded-3xl overflow-hidden border-2 border-[#7C9A87]/20 hover:border-[#C8A97E] transition-all shadow-lg hover:shadow-2xl group cursor-pointer h-full"
                >
                  <div className="relative h-56 overflow-hidden">
                    <ImageWithFallback
                      src={post.image || 'https://images.unsplash.com/photo-1605570381616-4d1dc384e9e8?w=800'}
                      alt={post.title}
                      className={`w-full h-full object-cover transition-transform duration-500 ${
                        hoveredBlog === post.id ? 'scale-110' : 'scale-100'
                      }`}
                    />
                    <div className={`absolute inset-0 bg-gradient-to-t from-[#1E3A34] via-transparent to-transparent transition-opacity ${
                      hoveredBlog === post.id ? 'opacity-60' : 'opacity-40'
                    }`} />
                  </div>
                  
                  <div className="p-6">
                    <div className="flex items-center space-x-4 text-sm text-[#7C9A87] mb-3">
                      <motion.span
                        className="flex items-center space-x-1"
                        animate={hoveredBlog === post.id ? { x: 3 } : { x: 0 }}
                      >
                        <Calendar className="w-4 h-4" />
                        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                      </motion.span>
                      <motion.span
                        className="flex items-center space-x-1"
                        animate={hoveredBlog === post.id ? { x: 3 } : { x: 0 }}
                      >
                        <User className="w-4 h-4" />
                        <span>{post.author}</span>
                      </motion.span>
                    </div>
                    
                    <motion.h2
                      className="text-2xl font-bold text-[#2B2B2B] mb-3 group-hover:text-[#C8A97E] transition"
                      animate={hoveredBlog === post.id ? { x: 5 } : { x: 0 }}
                    >
                      {post.title}
                    </motion.h2>
                    
                    <p className="text-[#1E3A34] leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}