import React, { useState, useEffect } from 'react';
import { servicesAPI, enquiriesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  GraduationCap, Clock, Monitor, BookOpen, CheckCircle, 
  Send, Sparkles, Award, Users, CheckCircle2, Phone, Loader2, AlertCircle 
} from 'lucide-react';

const S3Academy = () => {
  const { settings } = useAuth();
  const [courses, setCourses] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  // Enquiry modal state
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [selectedCourseForModal, setSelectedCourseForModal] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    college: '',
    training_type: 'Job-Oriented Training',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      try {
        const params = {};
        if (selectedCategory !== 'all') params.category = selectedCategory;
        const res = await servicesAPI.getCourses(params);
        if (res.data.success) {
          setCourses(res.data.courses);
        }
      } catch (err) {
        console.error('Error fetching courses:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, [selectedCategory]);

  const openEnquiryModal = (course = null) => {
    setSelectedCourseForModal(course);
    if (course) {
      setForm(prev => ({
        ...prev,
        training_type: course.category,
        message: `I would like to enquire about syllabus, fees, and batch schedules for ${course.title}.`
      }));
    }
    setSuccessMsg(false);
    setErrorMsg('');
    setEnquiryModalOpen(true);
  };

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.name || !form.email || !form.phone) {
      setErrorMsg('Please enter your name, email and phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await enquiriesAPI.submitTraining({
        name: form.name,
        email: form.email,
        phone: form.phone,
        college: form.college,
        course_id: selectedCourseForModal?.id || null,
        course_name: selectedCourseForModal?.title || form.training_type,
        training_type: form.training_type,
        message: form.message,
      });

      if (res.data.success) {
        setSuccessMsg(true);
        setForm({ name: '', email: '', phone: '', college: '', training_type: 'Job-Oriented Training', message: '' });
      }
    } catch (err) {
      setErrorMsg('Error submitting enquiry. Please contact us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-brand-950 text-white rounded-3xl p-6 sm:p-12 shadow-xl relative overflow-hidden">
        <div className="max-w-3xl space-y-4 relative z-10">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <GraduationCap className="w-4 h-4 text-emerald-400" />
            <span>S3 Academy • Corporate IT & Hardware Training</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            Launch Your Tech Career with <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-accent-400">
              Industry-Grade Practical Training
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
            Designed for engineering and diploma graduates. Master high-demand technologies through live project development, one-on-one mentorship, mock technical interviews, and 100% placement support.
          </p>

          <div className="pt-2 flex flex-wrap gap-4">
            <button
              onClick={() => openEnquiryModal(null)}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg transition-colors"
            >
              Enquire for Admission
            </button>
            <a
              href={`tel:${settings.contact_phone || '97893-39435'}`}
              className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-colors flex items-center space-x-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>Call Counselor: {settings.contact_phone || '97893-39435'}</span>
            </a>
          </div>
        </div>
      </div>

      {/* 4 Pillars Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">100% Real-Time Projects</h3>
          <p className="text-xs text-slate-500">Train on real corporate codebases rather than outdated textbook examples.</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">Corporate Mentors</h3>
          <p className="text-xs text-slate-500">Learn directly from senior software architects and embedded hardware engineers.</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Monitor className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">Hybrid Learning</h3>
          <p className="text-xs text-slate-500">Flexible options: interactive live online classes or dedicated lab sessions.</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">Placement Prep</h3>
          <p className="text-xs text-slate-500">Resume tailoring, GitHub portfolio curation, and mock technical interview rounds.</p>
        </div>
      </div>

      {/* Courses Section with Category Tabs */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-900">
              Featured Training Programs
            </h2>
            <p className="text-xs text-slate-500">
              Select a track to inspect syllabus breakdown, duration, and career paths.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Courses
            </button>
            <button
              onClick={() => setSelectedCategory('Job-Oriented Training')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                selectedCategory === 'Job-Oriented Training'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Job-Oriented
            </button>
            <button
              onClick={() => setSelectedCategory('Software Training')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                selectedCategory === 'Software Training'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Software
            </button>
            <button
              onClick={() => setSelectedCategory('Hardware Training')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                selectedCategory === 'Hardware Training'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Hardware & IoT
            </button>
          </div>
        </div>

        {/* Courses Cards Grid */}
        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {courses.map((course) => (
              <div 
                key={course.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {course.category}
                    </span>
                    {course.is_popular ? (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-50 text-amber-700">
                        High Placement Rate
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-slate-900">{course.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {course.short_description}
                    </p>
                  </div>

                  {/* Duration & Mode Meta */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex items-center space-x-1.5 text-slate-600">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{course.duration}</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-slate-600">
                      <Monitor className="w-3.5 h-3.5 text-blue-600" />
                      <span>{course.mode}</span>
                    </div>
                  </div>

                  {/* Syllabus Highlights */}
                  {Array.isArray(course.syllabus) && course.syllabus.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Curriculum Highlights:
                      </p>
                      <ul className="space-y-1 text-xs text-slate-700 font-medium">
                        {course.syllabus.slice(0, 4).map((syl, i) => (
                          <li key={i} className="flex items-center space-x-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{syl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {course.career_outcomes && (
                    <p className="text-xs text-slate-600 bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-100">
                      <strong>Career Roles:</strong> {course.career_outcomes}
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Training Fee</span>
                    <span className="text-lg font-black text-slate-900">
                      {course.fees ? `₹${parseFloat(course.fees).toLocaleString()}` : 'Contact for Fee Details'}
                    </span>
                  </div>

                  <button
                    onClick={() => openEnquiryModal(course)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition-colors"
                  >
                    Enquire & Register
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Enquiry Modal */}
      {enquiryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-100 font-sans">
            <div className="bg-gradient-to-r from-emerald-900 to-slate-900 text-white p-5 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-base">S3 Academy Training Enquiry</h3>
                <p className="text-xs text-emerald-200 mt-0.5">
                  {selectedCourseForModal ? selectedCourseForModal.title : 'General Training Consultation'}
                </p>
              </div>
              <button 
                onClick={() => setEnquiryModalOpen(false)}
                className="text-slate-300 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              {successMsg ? (
                <div className="text-center py-6 space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h4 className="font-bold text-base text-slate-900">Enquiry Received!</h4>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto">
                    Thank you for your interest in S3 Academy. Our course counselor will call you within 24 hours to explain syllabus, timings, and fee subsidies.
                  </p>
                  <button
                    onClick={() => setEnquiryModalOpen(false)}
                    className="mt-4 px-5 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="space-y-3.5 text-xs">
                  {errorMsg && (
                    <div className="p-2.5 rounded bg-red-50 text-red-700 text-xs">
                      {errorMsg}
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Arun Kumar"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="student@example.com"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Mobile Phone *</label>
                      <input
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="97893-39435"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">College / University</label>
                    <input
                      type="text"
                      value={form.college}
                      onChange={(e) => setForm({ ...form, college: e.target.value })}
                      placeholder="e.g. Anna University"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Message or Queries</label>
                    <textarea
                      rows={3}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Ask any questions regarding syllabus, duration, batch timings..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="pt-2 flex justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setEnquiryModalOpen(false)}
                      className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50 flex items-center space-x-1"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Submit Admission Enquiry</span>}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default S3Academy;
