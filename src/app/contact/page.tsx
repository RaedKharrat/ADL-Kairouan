'use client';

import React from 'react';
import Link from 'next/link';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/layout/PageHeader';
import { useMutation, useQuery } from '@tanstack/react-query';
import api, { endpoints } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useCookieConsent } from '@/hooks/useCookieConsent';

const CONTACT_TOPICS = [
  { id: 'Projet', label: 'Projet Local', defaultSubject: 'Proposition de projet local' },
  { id: 'Partenariat', label: 'Partenariat', defaultSubject: 'Demande de partenariat institutionnel' },
  { id: 'Engagement', label: 'Jeunes & Citoyenneté', defaultSubject: 'Engagement citoyen / Jeunes & Femmes' },
  { id: 'Innovation', label: 'Culture & Numérique', defaultSubject: 'Initiative culturelle ou numérique' },
  { id: 'Autre', label: 'Autre', defaultSubject: 'Demande d’information générale' },
] as const;

const MAX_MESSAGE_LENGTH = 2000;

export default function ContactPage() {
  const { consent, hasMediaConsent, updateConsent } = useCookieConsent();

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: async () => {
      const response = await api.get(endpoints.settingsPublic);
      return response.data.data;
    },
  });

  const [selectedTopic, setSelectedTopic] = React.useState<string>('Projet');
  const [formData, setFormData] = React.useState({
    name: '',
    email: '',
    subject: 'Proposition de projet local',
    message: '',
    phone: '',
  });
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  const contactEmail = settings?.contactEmail || 'contact@adltunisie.org';
  const contactPhone = settings?.contactPhone || '+216 55 566 536';
  const contactAddress = settings?.address || 'Kairouan, Tunisie';

  const mutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      await api.post(endpoints.contact, {
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim() || undefined,
        subject: data.subject.trim() || selectedTopic,
        message: data.message.trim(),
      });
    },
    onSuccess: () => {
      setSuccess(true);
      setError(null);
      setFieldErrors({});
      setFormData({
        name: '',
        email: '',
        subject: 'Proposition de projet local',
        message: '',
        phone: '',
      });
      setSelectedTopic('Projet');
    },
    onError: () => {
      setError(
        "Une erreur est survenue lors de l'envoi de votre message. Veuillez réessayer ou nous écrire directement par courriel."
      );
    },
  });

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errors.name = 'Veuillez indiquer votre nom complet.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim() || !emailRegex.test(formData.email.trim())) {
      errors.email = 'Veuillez saisir une adresse e-mail valide.';
    }
    if (!formData.subject.trim()) {
      errors.subject = 'Veuillez préciser le sujet de votre demande.';
    }
    if (!formData.message.trim() || formData.message.trim().length < 10) {
      errors.message = 'Votre message doit contenir au moins 10 caractères.';
    } else if (formData.message.length > MAX_MESSAGE_LENGTH) {
      errors.message = `Votre message ne peut pas dépasser ${MAX_MESSAGE_LENGTH} caractères.`;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validateForm()) return;
    mutation.mutate(formData);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleTopicSelect = (topic: (typeof CONTACT_TOPICS)[number]) => {
    setSelectedTopic(topic.id);
    const matchesPreset = CONTACT_TOPICS.some((t) => t.defaultSubject === formData.subject);
    if (!formData.subject.trim() || matchesPreset) {
      setFormData((prev) => ({ ...prev, subject: topic.defaultSubject }));
      if (fieldErrors.subject) {
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next.subject;
          return next;
        });
      }
    }
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard not available
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      {/* ─── HEADER ─────────────────────────────────────────────────────── */}
      <PageHeader
        title="Contact"
        highlight="& Dialogue"
        description="Une question, une proposition de projet ou un partenariat ? L'équipe d'ADL Tunisie est à votre écoute."
      />

      {/* ─── MAIN WORKSPACE ────────────────────────────────────────────── */}
      <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 mt-4 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT: CONTACT FORM (7 COLS) */}
          <div className="lg:col-span-7">
            <div className="bg-white dark:bg-slate-900/60 rounded-3xl p-6 sm:p-8 lg:p-10 border border-slate-200/70 dark:border-white/10 shadow-sm">
              {success ? (
                <div className="py-12 text-center space-y-6">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto border border-emerald-200/80 dark:border-emerald-500/20">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-2 max-w-md mx-auto">
                    <h2 className="text-2xl font-display font-bold tracking-tight text-slate-950 dark:text-white">
                      Message envoyé
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      Merci pour votre message. Notre équipe en prendra connaissance et vous répondra dans les plus brefs délais.
                    </p>
                  </div>
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSuccess(false)}
                      className="w-full sm:w-auto h-11 px-6 rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 text-sm font-semibold hover:bg-royal-600 dark:hover:bg-royal-600 dark:hover:text-white transition-colors"
                    >
                      Envoyer un autre message
                    </button>
                    <Link
                      href="/projects"
                      className="w-full sm:w-auto h-11 px-6 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
                    >
                      Voir nos projets
                    </Link>
                  </div>
                </div>
              ) : (
                <form className="space-y-6" onSubmit={handleSubmit} noValidate>
                  <div className="space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-slate-950 dark:text-white">
                      Envoyer un message
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Sélectionnez une thématique et décrivez votre demande ci-dessous.
                    </p>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-sm"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                      <p className="leading-relaxed">{error}</p>
                    </div>
                  )}

                  {/* Topic Selector */}
                  <div className="space-y-2.5">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block">
                      Thématique
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {CONTACT_TOPICS.map((topic) => {
                        const isSelected = selectedTopic === topic.id;
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            onClick={() => handleTopicSelect(topic)}
                            className={cn(
                              'h-9 px-4 rounded-full text-xs font-medium transition-all border',
                              isSelected
                                ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white shadow-sm'
                                : 'bg-slate-50 dark:bg-slate-950/40 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/10 hover:border-royal-600 hover:text-royal-600 dark:hover:text-royal-400'
                            )}
                          >
                            {topic.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div className="space-y-2">
                      <label
                        htmlFor="contact-name"
                        className="text-xs font-medium text-slate-700 dark:text-slate-300 block"
                      >
                        Nom complet <span className="text-royal-600">*</span>
                      </label>
                      <Input
                        id="contact-name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        placeholder="Votre nom et prénom"
                        aria-invalid={!!fieldErrors.name}
                        className={cn(
                          'bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-white/10 h-12 px-4 rounded-xl text-[16px] sm:text-sm focus-visible:ring-royal-600',
                          fieldErrors.name && 'border-red-500 focus-visible:ring-red-500'
                        )}
                      />
                      {fieldErrors.name && (
                        <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="contact-email"
                        className="text-xs font-medium text-slate-700 dark:text-slate-300 block"
                      >
                        Adresse e-mail <span className="text-royal-600">*</span>
                      </label>
                      <Input
                        id="contact-email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        placeholder="nom@exemple.com"
                        aria-invalid={!!fieldErrors.email}
                        className={cn(
                          'bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-white/10 h-12 px-4 rounded-xl text-[16px] sm:text-sm focus-visible:ring-royal-600',
                          fieldErrors.email && 'border-red-500 focus-visible:ring-red-500'
                        )}
                      />
                      {fieldErrors.email && (
                        <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
                      )}
                    </div>
                  </div>

                  {/* Phone & Subject */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="contact-phone"
                          className="text-xs font-medium text-slate-700 dark:text-slate-300"
                        >
                          Téléphone
                        </label>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">
                          Optionnel
                        </span>
                      </div>
                      <Input
                        id="contact-phone"
                        name="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="+216 -- --- ---"
                        className="bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-white/10 h-12 px-4 rounded-xl text-[16px] sm:text-sm focus-visible:ring-royal-600"
                      />
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="contact-subject"
                        className="text-xs font-medium text-slate-700 dark:text-slate-300 block"
                      >
                        Objet <span className="text-royal-600">*</span>
                      </label>
                      <Input
                        id="contact-subject"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        required
                        placeholder="Sujet de votre message"
                        aria-invalid={!!fieldErrors.subject}
                        className={cn(
                          'bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-white/10 h-12 px-4 rounded-xl text-[16px] sm:text-sm focus-visible:ring-royal-600',
                          fieldErrors.subject && 'border-red-500 focus-visible:ring-red-500'
                        )}
                      />
                      {fieldErrors.subject && (
                        <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.subject}</p>
                      )}
                    </div>
                  </div>

                  {/* Message */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="contact-message"
                        className="text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Message <span className="text-royal-600">*</span>
                      </label>
                      <span
                        className={cn(
                          'text-[11px]',
                          formData.message.length > MAX_MESSAGE_LENGTH ? 'text-red-600 font-medium' : 'text-slate-400'
                        )}
                      >
                        {formData.message.length} / {MAX_MESSAGE_LENGTH}
                      </span>
                    </div>
                    <textarea
                      id="contact-message"
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      required
                      rows={5}
                      placeholder="Décrivez votre projet, votre demande de partenariat ou votre question..."
                      aria-invalid={!!fieldErrors.message}
                      className={cn(
                        'flex w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-950/50 p-4 text-[16px] sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-royal-600 resize-none transition-all leading-relaxed',
                        fieldErrors.message && 'border-red-500 focus:ring-red-500'
                      )}
                    />
                    {fieldErrors.message && (
                      <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.message}</p>
                    )}
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <button
                      type="submit"
                      disabled={mutation.isPending}
                      className="w-full sm:w-auto sm:min-w-[220px] h-12 px-7 rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2.5 hover:bg-royal-600 dark:hover:bg-royal-600 dark:hover:text-white transition-colors shadow-sm disabled:opacity-50"
                    >
                      {mutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Envoi en cours...</span>
                        </>
                      ) : (
                        <>
                          <span>Envoyer le message</span>
                          <Send className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-royal-600 shrink-0" />
                      <span>
                        Voir notre{' '}
                        <Link href="/privacy" className="text-slate-700 dark:text-slate-200 underline hover:text-royal-600">
                          politique de confidentialité
                        </Link>
                        .
                      </span>
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* RIGHT: COORDINATES, MAP & QUICK LINKS (5 COLS) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Direct Coordinates Card */}
            <div className="bg-white dark:bg-slate-900/60 rounded-3xl p-6 sm:p-8 border border-slate-200/70 dark:border-white/10 shadow-sm space-y-5">
              <h2 className="text-lg font-display font-bold tracking-tight text-slate-950 dark:text-white">
                Coordonnées
              </h2>

              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {/* Email */}
                <div className="py-3.5 first:pt-0 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-royal-600 dark:text-royal-400 shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">E-mail</p>
                      <a
                        href={`mailto:${contactEmail}`}
                        className="text-sm font-semibold text-slate-950 dark:text-white hover:text-royal-600 dark:hover:text-royal-400 transition-colors break-all"
                      >
                        {contactEmail}
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('email', contactEmail)}
                    aria-label="Copier l'adresse e-mail"
                    title="Copier l'adresse e-mail"
                    className="w-9 h-9 rounded-xl border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-500 hover:text-royal-600 hover:border-royal-600 transition-colors shrink-0"
                  >
                    {copiedKey === 'email' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Phone */}
                <div className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-royal-600 dark:text-royal-400 shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Téléphone</p>
                      <a
                        href={`tel:${contactPhone.replace(/\s+/g, '')}`}
                        className="text-sm font-semibold text-slate-950 dark:text-white hover:text-royal-600 dark:hover:text-royal-400 transition-colors"
                      >
                        {contactPhone}
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('phone', contactPhone)}
                    aria-label="Copier le numéro de téléphone"
                    title="Copier le numéro de téléphone"
                    className="w-9 h-9 rounded-xl border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-500 hover:text-royal-600 hover:border-royal-600 transition-colors shrink-0"
                  >
                    {copiedKey === 'phone' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Address */}
                <div className="py-3.5 last:pb-0 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-royal-600 dark:text-royal-400 shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Adresse</p>
                    <p className="text-sm font-semibold text-slate-950 dark:text-white leading-snug">
                      {contactAddress.replace(/\n/g, ', ')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Map Card */}
            <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border border-slate-200/70 dark:border-white/10 shadow-sm bg-slate-100 dark:bg-slate-900">
              {hasMediaConsent ? (
                <>
                  <iframe
                    title="Localisation du siège ADL Tunisie à Kairouan"
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3241.184029012798!2d10.1034421!3d35.67247040000001!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12fdc5565c263411%3A0xfa4d9b15ce3d8121!2sADL%20Tunisie!5e0!3m2!1sen!2stn!4v1778919408348!5m2!1sen!2stn"
                    className="w-full h-full border-0"
                    allowFullScreen={true}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                  <a
                    href="https://www.google.com/maps/place/ADL+Tunisie/@35.6724704,10.1034421,17z"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-4 right-4 h-9 px-4 rounded-full bg-white/95 dark:bg-slate-950/90 backdrop-blur-md text-slate-950 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-md border border-slate-200/70 dark:border-white/10 hover:bg-royal-600 hover:text-white hover:border-royal-600 transition-colors"
                  >
                    <span>Ouvrir dans Maps</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </>
              ) : (
                <div className="w-full h-full p-6 flex flex-col items-center justify-center text-center gap-4 bg-slate-50 dark:bg-slate-900/70">
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-white/10 flex items-center justify-center text-royal-600 dark:text-royal-400 shadow-sm">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 max-w-xs">
                    <p className="text-sm font-semibold text-slate-950 dark:text-white">
                      {contactAddress.replace(/\n/g, ', ')}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      La carte Google Maps nécessite votre accord pour les médias externes.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateConsent({
                          preferences: consent?.preferences ?? false,
                          media: true,
                        })
                      }
                      className="h-9 px-4 rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold hover:bg-royal-600 dark:hover:bg-royal-600 dark:hover:text-white transition-colors"
                    >
                      Autoriser et afficher la carte
                    </button>
                    <a
                      href="https://www.google.com/maps/place/ADL+Tunisie/@35.6724704,10.1034421,17z"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:border-royal-600 hover:text-royal-600 transition-colors"
                    >
                      <span>Ouvrir dans Maps</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Compact Navigation Card */}
            <div className="bg-white dark:bg-slate-900/60 rounded-3xl p-6 border border-slate-200/70 dark:border-white/10 shadow-sm">
              <h2 className="text-sm font-display font-bold tracking-tight text-slate-950 dark:text-white mb-3">
                Ressources utiles
              </h2>

              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {[
                  {
                    title: 'Questions fréquentes',
                    subtitle: 'Réponses sur nos programmes et adhésions',
                    href: '/faq',
                  },
                  {
                    title: "À propos d'ADL Tunisie",
                    subtitle: 'Mission, statuts et équipe',
                    href: '/about',
                  },
                  {
                    title: 'Rapports & Transparence',
                    subtitle: 'Bilans annuels et documents officiels',
                    href: '/reports',
                  },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-950 dark:text-white group-hover:text-royal-600 dark:group-hover:text-royal-400 transition-colors">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                    <div className="w-8 h-8 rounded-full border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 text-slate-500 group-hover:bg-royal-600 group-hover:border-royal-600 group-hover:text-white transition-colors">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
