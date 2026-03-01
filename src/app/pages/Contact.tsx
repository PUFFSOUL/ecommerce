import { Mail, Phone, MapPin, Send } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { motion } from 'motion/react';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [focusedField, setFocusedField] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    toast.success('Message sent! We\'ll get back to you soon.');
    setFormData({ name: '', email: '', subject: '', message: '' });
  }

  return (
    <div className="min-h-screen bg-[#F2EFEA] py-16 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-5xl md:text-6xl font-bold text-[#2B2B2B] mb-4">
            Get in <span className="text-[#C8A97E]">Touch</span>
          </h1>
          <p className="text-[#1E3A34] text-xl">We'd love to hear from you</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-3xl p-8 shadow-lg border border-[#7C9A87]/20"
          >
            <h2 className="text-3xl font-bold text-[#2B2B2B] mb-6">Send a Message</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <motion.div
                whileFocus={{ scale: 1.02 }}
                className="relative"
              >
                <input
                  type="text"
                  placeholder="Your Name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  onFocus={() => setFocusedField('name')}
                  onBlur={() => setFocusedField(null)}
                  className={`w-full bg-[#F2EFEA] text-[#2B2B2B] px-6 py-4 rounded-xl border-2 transition-all outline-none ${
                    focusedField === 'name' ? 'border-[#C8A97E] shadow-lg' : 'border-[#7C9A87]/30'
                  }`}
                />
              </motion.div>
              
              <motion.div whileFocus={{ scale: 1.02 }}>
                <input
                  type="email"
                  placeholder="Your Email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  className={`w-full bg-[#F2EFEA] text-[#2B2B2B] px-6 py-4 rounded-xl border-2 transition-all outline-none ${
                    focusedField === 'email' ? 'border-[#C8A97E] shadow-lg' : 'border-[#7C9A87]/30'
                  }`}
                />
              </motion.div>
              
              <motion.div whileFocus={{ scale: 1.02 }}>
                <input
                  type="text"
                  placeholder="Subject"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  onFocus={() => setFocusedField('subject')}
                  onBlur={() => setFocusedField(null)}
                  className={`w-full bg-[#F2EFEA] text-[#2B2B2B] px-6 py-4 rounded-xl border-2 transition-all outline-none ${
                    focusedField === 'subject' ? 'border-[#C8A97E] shadow-lg' : 'border-[#7C9A87]/30'
                  }`}
                />
              </motion.div>
              
              <motion.div whileFocus={{ scale: 1.02 }}>
                <textarea
                  placeholder="Your Message"
                  required
                  rows={6}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  onFocus={() => setFocusedField('message')}
                  onBlur={() => setFocusedField(null)}
                  className={`w-full bg-[#F2EFEA] text-[#2B2B2B] px-6 py-4 rounded-xl border-2 transition-all outline-none resize-none ${
                    focusedField === 'message' ? 'border-[#C8A97E] shadow-lg' : 'border-[#7C9A87]/30'
                  }`}
                />
              </motion.div>
              
              <motion.button
                type="submit"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-full bg-gradient-to-r from-[#C8A97E] to-[#7C9A87] text-white py-4 rounded-xl font-bold text-lg hover:shadow-xl transition-all flex items-center justify-center space-x-2"
              >
                <Send className="w-5 h-5" />
                <span>Send Message</span>
              </motion.button>
            </form>
          </motion.div>

          {/* Contact Information */}
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-3xl p-8 shadow-lg border border-[#7C9A87]/20"
            >
              <h2 className="text-3xl font-bold text-[#2B2B2B] mb-6">Contact Info</h2>
              <div className="space-y-6">
                <motion.div
                  whileHover={{ x: 5 }}
                  className="flex items-start space-x-4 p-4 rounded-xl hover:bg-[#F2EFEA] transition cursor-pointer"
                >
                  <div className="w-12 h-12 bg-[#C8A97E] rounded-full flex items-center justify-center flex-shrink-0">
                    <Mail className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-[#2B2B2B] font-bold mb-1">Email Us</h3>
                    <a href="mailto:rollingcloud03@gmail.com" className="text-[#7C9A87] hover:text-[#C8A97E] transition">
                      rollingcloud03@gmail.com
                    </a>
                  </div>
                </motion.div>
                
                <motion.div
                  whileHover={{ x: 5 }}
                  className="flex items-start space-x-4 p-4 rounded-xl hover:bg-[#F2EFEA] transition cursor-pointer"
                >
                  <div className="w-12 h-12 bg-[#7C9A87] rounded-full flex items-center justify-center flex-shrink-0">
                    <Phone className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-[#2B2B2B] font-bold mb-1">Call Us</h3>
                    <a href="tel:+254795017986" className="text-[#7C9A87] hover:text-[#C8A97E] transition">
                      +254 795 017 986
                    </a>
                  </div>
                </motion.div>
                
                <motion.div
                  whileHover={{ x: 5 }}
                  className="flex items-start space-x-4 p-4 rounded-xl hover:bg-[#F2EFEA] transition cursor-pointer"
                >
                  <div className="w-12 h-12 bg-[#1E3A34] rounded-full flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-[#2B2B2B] font-bold mb-1">Location</h3>
                    <p className="text-[#7C9A87]">Nairobi, Kenya</p>
                  </div>
                </motion.div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-gradient-to-br from-[#C8A97E] to-[#7C9A87] rounded-3xl p-8 shadow-lg text-white"
            >
              <h3 className="text-2xl font-bold mb-4">Business Hours</h3>
              <div className="space-y-2">
                <p className="flex justify-between">
                  <span className="font-semibold">Monday - Saturday</span>
                  <span>9:00 AM - 8:00 PM</span>
                </p>
                <p className="flex justify-between">
                  <span className="font-semibold">Sunday</span>
                  <span>Closed</span>
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}