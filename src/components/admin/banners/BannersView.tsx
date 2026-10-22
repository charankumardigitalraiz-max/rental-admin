'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  UploadCloud,
  Smartphone,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  XCircle,
  Edit3,
  RotateCcw,
  Check,
  X,
  MoreHorizontal,
  Link as LinkIcon,
  ChevronRight,
  Sparkles,
  LayoutGrid,
  Layers,
  Ruler,
  Plus,
  Image as ImageIcon,
} from 'lucide-react';
import { BannerItem, UserBannerSection, BannerAppType } from '@/types';
import { useBannerStore } from '@/store/useBannerStore';
import { useToast } from '@/context/ToastContext';

export default function BannersView() {
  const { toast } = useToast();
  const {
    banners,
    isLoading,
    isUploading,
    isSaving,
    selectedBannerForEdit,
    isPreviewOpen,
    openEditModal,
    closeEditModal,
    openPreview,
    closePreview,
    fetchBanners,
    createBanner,
    uploadMultipleImages,
    addSingleBannerUrl,
    updateBanner,
    deleteBanner,
    toggleActive,
    moveOrder,
  } = useBannerStore();

  // Primary Tabs matching reference image:
  // Tab 1: "Section banner" (Intro Screen)
  // Tab 2: "Position banners" (Home Screen Top & Middle)
  const [activeMainTab, setActiveMainTab] = useState<'intro' | 'home'>('intro');

  // Sub-tab for Home Screen (Top Hero vs Middle Section)
  const [homeSubTab, setHomeSubTab] = useState<'home_hero' | 'home_middle'>('home_hero');

  // Active section currently selected
  const activeSection: UserBannerSection =
    activeMainTab === 'intro' ? 'intro_screen' : homeSubTab;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Create / Upload Banner Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState<{
    title: string;
    section: UserBannerSection;
    order: number;
    actionUrl: string;
  }>({
    title: '',
    section: 'intro_screen',
    order: 1,
    actionUrl: '',
  });
  const [createImageFile, setCreateImageFile] = useState<File | null>(null);
  const [createImagePreview, setCreateImagePreview] = useState<string | null>(null);
  const [isModalDragOver, setIsModalDragOver] = useState(false);
  const modalFileInputRef = useRef<HTMLInputElement>(null);

  // Delete modal state
  const [bannerToDelete, setBannerToDelete] = useState<BannerItem | null>(null);

  // Quick Add via URL modal state
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [urlForm, setUrlForm] = useState({ imageUrl: '', title: '', subtitle: '', actionUrl: '' });

  // Edit modal state
  const [editForm, setEditForm] = useState({ title: '', subtitle: '', actionUrl: '', isActive: true });

  // Simulator state
  const [simSlide, setSimSlide] = useState(0);

  useEffect(() => {
    fetchBanners('user');
  }, [fetchBanners]);

  useEffect(() => {
    if (selectedBannerForEdit) {
      setEditForm({
        title: selectedBannerForEdit.title || '',
        subtitle: selectedBannerForEdit.subtitle || '',
        actionUrl: selectedBannerForEdit.actionUrl || '',
        isActive: selectedBannerForEdit.isActive,
      });
    }
  }, [selectedBannerForEdit]);

  // Filter banners strictly for User App
  const currentAppBanners = banners.filter((b) => !b.appType || b.appType === 'user');

  // Counts
  const introBanners = currentAppBanners
    .filter((b) => b.section === 'intro_screen')
    .sort((a, b) => a.order - b.order);

  const heroBanners = currentAppBanners
    .filter((b) => b.section === 'home_hero')
    .sort((a, b) => a.order - b.order);

  const middleBanners = currentAppBanners
    .filter((b) => b.section === 'home_middle')
    .sort((a, b) => a.order - b.order);

  const currentSectionBanners =
    activeSection === 'intro_screen'
      ? introBanners
      : activeSection === 'home_hero'
        ? heroBanners
        : middleBanners;

  const openCreateModal = (preselectedFile?: File) => {
    const targetSection = activeSection;
    const count = currentAppBanners.filter((b) => b.section === targetSection).length;

    setCreateForm({
      title: preselectedFile ? preselectedFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') : '',
      section: targetSection,
      order: count + 1,
      actionUrl: '',
    });

    if (preselectedFile) {
      setCreateImageFile(preselectedFile);
      setCreateImagePreview(URL.createObjectURL(preselectedFile));
    } else {
      setCreateImageFile(null);
      setCreateImagePreview(null);
    }

    setIsCreateModalOpen(true);
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    if (createImagePreview && createImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(createImagePreview);
    }
    setCreateImageFile(null);
    setCreateImagePreview(null);
  };

  const handleSectionChange = (newSection: UserBannerSection) => {
    const count = currentAppBanners.filter((b) => b.section === newSection).length;
    setCreateForm((prev) => ({
      ...prev,
      section: newSection,
      order: count + 1,
    }));
  };

  const handleModalFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      toast.error('Images Only Allowed', 'Please select a valid image file (PNG, JPG, WEBP, GIF).');
      return;
    }
    if (createImagePreview && createImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(createImagePreview);
    }
    setCreateImageFile(file);
    setCreateImagePreview(URL.createObjectURL(file));
    if (!createForm.title.trim()) {
      setCreateForm((prev) => ({
        ...prev,
        title: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
      }));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!createForm.title.trim()) {
      toast.error('Banner Name Required', 'Please enter a name for the banner.');
      return;
    }

    if (!createImageFile) {
      toast.error('Image Required', 'Please select or upload an image file.');
      return;
    }

    const res = await createBanner({
      appType: 'user',
      section: createForm.section,
      title: createForm.title.trim(),
      order: Number(createForm.order) || 1,
      file: createImageFile,
      actionUrl: createForm.actionUrl.trim(),
    });

    if (res.success) {
      toast.success(
        'Banner Created',
        `"${createForm.title}" added to ${createForm.section === 'intro_screen'
          ? 'Intro Screen'
          : createForm.section === 'home_hero'
            ? 'Homepage Hero'
            : 'Homepage Middle Section'
        } at position #${createForm.order}.`
      );
      closeCreateModal();
    } else {
      toast.error('Upload Failed', res.error || 'Failed to create banner.');
    }
  };

  // Handle files selected directly (strictly images only)
  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    if (!file.type.startsWith('image/')) {
      toast.error(
        'Images Only Allowed',
        `File "${file.name}" is not an image. Only PNG, JPG, JPEG, WEBP, and GIF formats are accepted.`
      );
      return;
    }
    openCreateModal(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (!file.type.startsWith('image/')) {
        toast.error('Images Only Allowed', 'Please select a valid image file (PNG, JPG, WEBP, GIF).');
        return;
      }
      openCreateModal(file);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBannerForEdit) return;

    const ok = await updateBanner(selectedBannerForEdit.id || selectedBannerForEdit._id!, editForm);
    if (ok) {
      toast.success('Updated', 'Banner details updated successfully.');
    }
  };

  const handleAddUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlForm.imageUrl.trim()) {
      toast.error('Validation', 'Please provide an image URL.');
      return;
    }

    const ok = await addSingleBannerUrl(
      activeSection,
      urlForm.imageUrl.trim(),
      urlForm.title.trim(),
      urlForm.subtitle.trim(),
      urlForm.actionUrl.trim(),
      'user'
    );

    if (ok) {
      toast.success('Added', 'Banner image added successfully.');
      setIsUrlModalOpen(false);
      setUrlForm({ imageUrl: '', title: '', subtitle: '', actionUrl: '' });
    }
  };

  const confirmDelete = async () => {
    if (!bannerToDelete) return;
    const ok = await deleteBanner(bannerToDelete.id || bannerToDelete._id!);
    if (ok) {
      toast.success('Deleted', 'Banner image removed.');
    }
    setBannerToDelete(null);
  };

  // Section titles, subtitles, and exact dimensions requested
  const sectionMeta = {
    intro_screen: {
      title: 'Intro Onboarding',
      subtitle: 'User app intro / onboarding walkthrough screen',
      desc: 'Intro onboarding screen',
      sizeSpec: 'Width: 1000 px · Height: 667 px',
      shortSize: '1000 × 667 px',
      ratio: '3:2 / Landscape',
    },
    home_hero: {
      title: 'Home Hero Carousel',
      subtitle: 'Homepage / editorial top carousel banner',
      desc: 'Home hero top carousel',
      sizeSpec: 'Width: 717 px · Height: 297 px',
      shortSize: '717 × 297 px',
      ratio: '~2.4:1 / Wide banner',
    },
    home_middle: {
      title: 'Home Middle Promo Banner',
      subtitle: 'Homepage / middle promotional strip',
      desc: 'Home middle promo strip',
      sizeSpec: '300 × 300 px (up to 360 × 360 px)',
      shortSize: '300 × 300 px',
      ratio: '1:1 / Square',
    },
  }[activeSection];

  return (
    <div className="space-y-4 max-w-7xl mx-auto font-sans">
      {/* SINGLE UNIFIED CARD FOR ENTIRE SCREEN */}
      <div className="card-white overflow-hidden shadow-2xs">
        {/* 1. CARD HEADER: SEGMENTED TABS */}
        <div className="p-4 sm:p-5 border-b border-stone-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3.5 bg-white">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Section Segmented Tabs */}
            <div className="inline-flex items-center bg-stone-100/90 p-1.5 rounded-2xl border border-stone-200/80 shadow-inner gap-1">
              {/* Tab 1: Intro Screen Banners */}
              <button
                type="button"
                onClick={() => setActiveMainTab('intro')}
                className={`group flex items-center gap-2.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${activeMainTab === 'intro'
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-black/[0.06]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-stone-200/50'
                  }`}
              >
                <Smartphone
                  className={`w-4 h-4 transition-colors ${activeMainTab === 'intro' ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                />
                <span>Intro banner</span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-full font-mono transition-colors ${activeMainTab === 'intro'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-stone-200/80 text-slate-600'
                    }`}
                >
                  {introBanners.length < 10 ? `0${introBanners.length}` : introBanners.length}
                </span>
              </button>

              {/* Tab 2: Home Screen Banners */}
              <button
                type="button"
                onClick={() => setActiveMainTab('home')}
                className={`group flex items-center gap-2.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${activeMainTab === 'home'
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-black/[0.06]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-stone-200/50'
                  }`}
              >
                <LayoutGrid
                  className={`w-4 h-4 transition-colors ${activeMainTab === 'home' ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                />
                <span>Home banners</span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-full font-mono transition-colors ${activeMainTab === 'home'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-stone-200/80 text-slate-600'
                    }`}
                >
                  {heroBanners.length + middleBanners.length < 10
                    ? `0${heroBanners.length + middleBanners.length}`
                    : heroBanners.length + middleBanners.length}
                </span>
              </button>
            </div>
          </div>

          {/* Action Controls & Sub-tabs */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Sub-position selector when Home Screen tab is active */}
            {activeMainTab === 'home' && (
              <div className="inline-flex items-center bg-stone-100/90 p-1 rounded-xl border border-stone-200/80 shadow-2xs text-xs font-medium gap-1 animate-in fade-in duration-200">
                <button
                  type="button"
                  onClick={() => setHomeSubTab('home_hero')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-150 cursor-pointer ${homeSubTab === 'home_hero'
                    ? 'bg-[#0b2920] text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-stone-200/50'
                    }`}
                >
                  <Layers className="w-3.5 h-3.5 opacity-80" />
                  <span>Top Hero</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-semibold ${homeSubTab === 'home_hero' ? 'bg-white/20 text-white' : 'bg-stone-200 text-slate-600'
                      }`}
                  >
                    {heroBanners.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setHomeSubTab('home_middle')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-150 cursor-pointer ${homeSubTab === 'home_middle'
                    ? 'bg-[#0b2920] text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-stone-200/50'
                    }`}
                >
                  <Sparkles className="w-3.5 h-3.5 opacity-80" />
                  <span>Middle Feed</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-semibold ${homeSubTab === 'home_middle' ? 'bg-white/20 text-white' : 'bg-stone-200 text-slate-600'
                      }`}
                  >
                    {middleBanners.length}
                  </span>
                </button>
              </div>
            )}

            {/* Add Banner Button */}
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0b2920] hover:bg-[#064233] text-white text-xs font-semibold rounded-lg shadow-2xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Banner</span>
            </button>

            {/* Quick Sync Button */}
            <button
              type="button"
              onClick={() => fetchBanners('user')}
              className="p-1.5 text-slate-500 hover:text-slate-900 bg-stone-50 hover:bg-stone-100 border border-stone-200/90 rounded-lg transition-colors cursor-pointer"
              title="Refresh / Sync"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-primary' : ''}`} />
            </button>
          </div>
        </div>

        {/* Dimensions Quick Reference Guide Bar */}
        {/* <div className="bg-stone-50/80 border-b border-stone-200/80 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <Ruler className="w-3.5 h-3.5 text-emerald-700" />
            <span>Placement Dimensions:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            
            <button
              type="button"
              onClick={() => setActiveMainTab('intro')}
              className={`px-3 py-1 rounded-lg border text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSection === 'intro_screen'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold shadow-2xs ring-1 ring-emerald-200'
                  : 'bg-white border-stone-200 text-slate-600 hover:bg-stone-100 hover:text-slate-900'
              }`}
            >
              <span className="font-semibold text-slate-800">Intro Page:</span>
              <span className="font-mono font-bold text-emerald-700">Width: 1000 px · Height: 667 px</span>
            </button>

           
            <button
              type="button"
              onClick={() => {
                setActiveMainTab('home');
                setHomeSubTab('home_hero');
              }}
              className={`px-3 py-1 rounded-lg border text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSection === 'home_hero'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold shadow-2xs ring-1 ring-emerald-200'
                  : 'bg-white border-stone-200 text-slate-600 hover:bg-stone-100 hover:text-slate-900'
              }`}
            >
              <span className="font-semibold text-slate-800">Home Hero:</span>
              <span className="font-mono font-bold text-emerald-700">Width: 717 px · Height: 297 px</span>
            </button>

       
            <button
              type="button"
              onClick={() => {
                setActiveMainTab('home');
                setHomeSubTab('home_middle');
              }}
              className={`px-3 py-1 rounded-lg border text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSection === 'home_middle'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold shadow-2xs ring-1 ring-emerald-200'
                  : 'bg-white border-stone-200 text-slate-600 hover:bg-stone-100 hover:text-slate-900'
              }`}
            >
              <span className="font-semibold text-slate-800">Home Middle:</span>
              <span className="font-mono font-bold text-emerald-700">300 × 300 px (up to 360 × 360 px)</span>
            </button>
          </div>
        </div> */}

        {/* 2. CARD BODY: TWO-COLUMN MAIN CONTENT: LEFT (UPLOAD DROPZONE) & RIGHT (QUEUE) */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT COLUMN: UPLOAD DROPZONE (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              {/* Hidden Input strictly for images */}
              <input
                type="file"
                ref={fileInputRef}
                multiple
                accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
                onChange={(e) => handleFiles(e.target.files)}
                className="hidden"
              />

              {/* LARGE DASHED DROP AREA EXACTLY MATCHING DESIGN */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                onClick={() => openCreateModal()}
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all my-3 flex flex-col items-center justify-center ${isDragOver
                  ? 'border-emerald-600 bg-emerald-50/50 scale-[1.01]'
                  : 'border-stone-200 bg-stone-50/30 hover:bg-emerald-50/20 hover:border-emerald-700/60'
                  }`}
              >
                {/* Cloud Upload Icon Circle */}
                <div className="w-14 h-14 rounded-full bg-white border border-stone-200 flex items-center justify-center text-slate-800 shadow-2xs mb-3">
                  <UploadCloud className="w-6 h-6 text-slate-700 stroke-[1.5]" />
                </div>

                {/* Required Size Pill */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold mb-3 shadow-2xs">
                  <Ruler className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Required Size: <strong className="font-mono text-emerald-900">{sectionMeta.sizeSpec}</strong></span>
                </div>

                <h3 className="text-base font-bold text-slate-900">
                  Drop banner image here
                </h3>
                <p className="text-xs text-slate-400 mt-1 mb-4">
                  or click to configure name, position, screen & upload
                </p>

                {/* Solid Dark Green Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openCreateModal();
                  }}
                  disabled={isUploading}
                  className="bg-[#0b2920] hover:bg-[#064233] text-white text-xs md:text-sm font-semibold px-6 py-2.5 rounded-lg shadow-sm transition-all cursor-pointer flex items-center gap-2 disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Banner</span>
                </button>

                <div className="mt-4 flex flex-col items-center gap-0.5">
                  <span className="text-xs font-bold text-slate-700 font-mono">
                    📐 {sectionMeta.sizeSpec}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono tracking-wide">
                    JPG · PNG · WEBP · GIF · Max 10 MB
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: QUEUE LIST (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col border-t lg:border-t-0 lg:border-l border-stone-100 pt-5 lg:pt-0 lg:pl-6">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>Queue</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-slate-600 font-mono">
                  {currentSectionBanners.length}
                </span>
              </h3>
              <span className="text-xs text-slate-400">Ready for dispatch</span>
            </div>

            {/* Queue Items List (Max 3 visible at once, rest scrollable) */}
            <div className="space-y-3 overflow-y-auto max-h-[348px] pr-1.5 flex-1 [scrollbar-width:thin]">
              {currentSectionBanners.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center text-slate-400 mb-2">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <span>No images in queue for this section.</span>
                  <span className="text-[11px] text-slate-400 mt-0.5">Use the upload box on the left to add slides.</span>
                </div>
              ) : (
                currentSectionBanners.map((banner, index) => {
                  const filename =
                    banner.imageUrl.split('/').pop() || banner.title || `image-${banner.order}.jpg`;

                  return (
                    <div
                      key={banner.id || banner._id}
                      className="bg-white rounded-xl p-3 border border-stone-200/80 hover:border-stone-300 transition-all flex items-center gap-3.5 relative shadow-2xs group"
                    >
                      {/* Thumbnail Matching Exact Proportions */}
                      <img
                        src={banner.imageUrl}
                        alt={banner.title || filename}
                        className="w-32 sm:w-36 h-20 rounded-xl object-cover border border-stone-200/80 shrink-0 bg-slate-900"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=400&q=80';
                        }}
                      />

                      {/* Metadata */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-stone-100 text-slate-700 rounded font-mono border border-stone-200">
                            #{banner.order}
                          </span>
                          <h4 className="text-sm font-bold text-slate-900 truncate">
                            {banner.title || `Slide #${banner.order}`}
                          </h4>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate font-mono">
                          {banner.actionUrl ? `Action: ${banner.actionUrl}` : filename}
                        </p>

                        {/* Ready / Live Badge */}
                        <div className="mt-1.5 flex items-center gap-1.5">
                          {banner.isActive ? (
                            <span className="bg-[#e6f4ea] text-[#137333] text-[10.5px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 w-fit">
                              <CheckCircle2 className="w-3 h-3 text-[#137333]" />
                              <span>Ready</span>
                            </span>
                          ) : (
                            <span className="bg-stone-100 text-slate-500 text-[10.5px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 w-fit">
                              <XCircle className="w-3 h-3 text-slate-400" />
                              <span>Hidden</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Direct Delete Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setBannerToDelete(banner);
                        }}
                        className="p-2 text-rose-500 hover:text-rose-700 bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0 border border-transparent hover:border-rose-100"
                        title="Delete image"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. APP PHONE SIMULATOR MODAL */}
      {isPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-sm w-full p-5 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-white">
              <span className="text-xs font-bold">User Mobile App Simulator</span>
              <button
                onClick={closePreview}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-1 bg-slate-800 p-1 rounded-xl text-xs font-semibold text-center">
              <button
                onClick={() => {
                  setActiveMainTab('intro');
                  setSimSlide(0);
                }}
                className={`py-1.5 rounded-lg transition-all ${activeMainTab === 'intro' ? 'bg-[#0b2920] text-white' : 'text-slate-400'
                  }`}
              >
                Intro Screen
              </button>
              <button
                onClick={() => {
                  setActiveMainTab('home');
                  setSimSlide(0);
                }}
                className={`py-1.5 rounded-lg transition-all ${activeMainTab === 'home' ? 'bg-[#0b2920] text-white' : 'text-slate-400'
                  }`}
              >
                Home Screen
              </button>
            </div>

            {/* Mock Screen */}
            <div className="mt-4 bg-slate-950 rounded-[32px] p-3.5 border-4 border-slate-800 shadow-inner relative overflow-hidden select-none">
              <div className="w-24 h-4 bg-slate-800 rounded-full mx-auto mb-3" />

              {activeMainTab === 'intro' ? (
                <div className="bg-[#0b131f] rounded-2xl p-3 min-h-[400px] text-white flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10.5px] text-slate-400">
                    <span className="font-bold text-white">DrivePulse</span>
                    <span className="text-amber-400">Skip</span>
                  </div>

                  {introBanners.length > 0 ? (
                    <div className="my-auto space-y-3">
                      <div className="aspect-[4/5] rounded-xl overflow-hidden relative shadow-lg bg-slate-900 border border-slate-800">
                        <img
                          src={introBanners[simSlide % introBanners.length]?.imageUrl}
                          alt="Intro"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                        <div className="absolute bottom-3 left-3 right-3">
                          <h4 className="text-sm font-bold text-white">
                            {introBanners[simSlide % introBanners.length]?.title || 'Welcome'}
                          </h4>
                          <p className="text-[11px] text-slate-300 mt-0.5">
                            {introBanners[simSlide % introBanners.length]?.subtitle || ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-1.5">
                        {introBanners.map((_, i) => (
                          <div
                            key={i}
                            className={`h-1.5 rounded-full transition-all ${i === simSlide % introBanners.length ? 'w-5 bg-amber-400' : 'w-1.5 bg-slate-700'
                              }`}
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center my-auto text-xs text-slate-400">No intro banners</div>
                  )}

                  <button
                    onClick={() => setSimSlide((s) => (s + 1) % (introBanners.length || 1))}
                    className="w-full py-2 bg-[#0b2920] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1"
                  >
                    <span>Next Slide</span>
                    <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
                  </button>
                </div>
              ) : (
                <div className="bg-[#0b131f] rounded-2xl p-3 min-h-[400px] text-white space-y-3 overflow-y-auto max-h-[400px]">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pb-2 border-b border-slate-800">
                    <span className="font-bold text-white">DrivePulse</span>
                    <span className="text-[10px] text-amber-400">Home Feed</span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                      Top Hero Carousel
                    </span>
                    {heroBanners.length > 0 ? (
                      <div className="aspect-[16/7] rounded-xl overflow-hidden relative border border-amber-500/30">
                        <img
                          src={heroBanners[0]?.imageUrl}
                          alt="Hero"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                        <div className="absolute bottom-2 left-2 right-2">
                          <h5 className="text-[11px] font-bold text-white">
                            {heroBanners[0]?.title || 'Hero Banner'}
                          </h5>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 text-center text-[10px] text-slate-500 bg-slate-900 rounded-lg">
                        No hero banners
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                      Middle Section Promo
                    </span>
                    {middleBanners.length > 0 ? (
                      <div className="aspect-[16/6] rounded-xl overflow-hidden relative border border-purple-500/30">
                        <img
                          src={middleBanners[0]?.imageUrl}
                          alt="Middle"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                        <div className="absolute bottom-2 left-2 right-2">
                          <h5 className="text-[11px] font-bold text-white">
                            {middleBanners[0]?.title || 'Middle Banner'}
                          </h5>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 text-center text-[10px] text-slate-500 bg-slate-900 rounded-lg">
                        No middle banners
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. EDIT BANNER MODAL */}
      {selectedBannerForEdit && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Edit Slide #{selectedBannerForEdit.order}
              </h3>
              <button onClick={closeEditModal} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Click Action Route / Link (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. /booking/driver"
                  value={editForm.actionUrl}
                  onChange={(e) => setEditForm({ ...editForm, actionUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0b2920] focus:outline-none font-mono"
                />
                <span className="text-[10.5px] text-slate-400">Where the customer is redirected upon clicking this slide.</span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="text-xs font-bold text-slate-700">Display Status:</label>
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, isActive: !editForm.isActive })}
                  className={`px-3 py-1 text-xs font-bold rounded-lg cursor-pointer ${editForm.isActive ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-stone-200 text-slate-700'
                    }`}
                >
                  {editForm.isActive ? 'Active (Ready)' : 'Hidden'}
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 bg-[#0b2920] text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. ADD VIA URL MODAL */}
      {isUrlModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Add Image via Direct URL</h3>
              <button onClick={() => setIsUrlModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddUrlSubmit} className="mt-4 space-y-3.5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-xs text-emerald-800 flex items-center justify-between">
                <span className="font-semibold">Target Size:</span>
                <span className="font-mono font-bold">{sectionMeta.sizeSpec}</span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Image Direct URL *</label>
                <input
                  type="url"
                  required
                  placeholder="https://images.unsplash.com/photo-..."
                  value={urlForm.imageUrl}
                  onChange={(e) => setUrlForm({ ...urlForm, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0b2920] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Click Action Route (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. /booking/driver"
                  value={urlForm.actionUrl}
                  onChange={(e) => setUrlForm({ ...urlForm, actionUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0b2920] focus:outline-none font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUrlModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 bg-[#0b2920] text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  Add Banner Image
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / UPLOAD BANNER MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-stone-200 animate-in zoom-in-95 duration-200 my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">
                    Add New Banner
                  </h3>
                  <p className="text-xs text-slate-400">
                    Configure banner name, screen, position, and image upload.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCreateModal}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              {/* 1. Name of Banner */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>Banner Name *</span>
                  <span className="text-[11px] font-normal text-slate-400">Identifiable title</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Welcome Intro Slide or Summer Special"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-stone-200 rounded-xl focus:ring-2 focus:ring-[#0b2920] focus:outline-none transition-all"
                />
              </div>

              {/* 2. Target Screen */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  Select Screen *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {/* Intro Screen */}
                  <button
                    type="button"
                    onClick={() => handleSectionChange('intro_screen')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${createForm.section === 'intro_screen'
                      ? 'bg-emerald-50/80 border-emerald-600 ring-2 ring-emerald-600/30'
                      : 'border-stone-200 hover:border-stone-300 bg-stone-50/40'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <Smartphone className={`w-4 h-4 ${createForm.section === 'intro_screen' ? 'text-emerald-700' : 'text-slate-400'}`} />
                      {createForm.section === 'intro_screen' && (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      )}
                    </div>
                    <div className="mt-2">
                      <p className="text-xs font-bold text-slate-900 leading-tight">Intro Screen</p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">1000 × 667</p>
                    </div>
                  </button>

                  {/* Home Hero Top */}
                  <button
                    type="button"
                    onClick={() => handleSectionChange('home_hero')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${createForm.section === 'home_hero'
                      ? 'bg-emerald-50/80 border-emerald-600 ring-2 ring-emerald-600/30'
                      : 'border-stone-200 hover:border-stone-300 bg-stone-50/40'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <Layers className={`w-4 h-4 ${createForm.section === 'home_hero' ? 'text-emerald-700' : 'text-slate-400'}`} />
                      {createForm.section === 'home_hero' && (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      )}
                    </div>
                    <div className="mt-2">
                      <p className="text-xs font-bold text-slate-900 leading-tight">Home Screen Top Hero</p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">717 × 297</p>
                    </div>
                  </button>

                  {/* Home Middle Feed */}
                  <button
                    type="button"
                    onClick={() => handleSectionChange('home_middle')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${createForm.section === 'home_middle'
                      ? 'bg-emerald-50/80 border-emerald-600 ring-2 ring-emerald-600/30'
                      : 'border-stone-200 hover:border-stone-300 bg-stone-50/40'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <Sparkles className={`w-4 h-4 ${createForm.section === 'home_middle' ? 'text-emerald-700' : 'text-slate-400'}`} />
                      {createForm.section === 'home_middle' && (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      )}
                    </div>
                    <div className="mt-2">
                      <p className="text-xs font-bold text-slate-900 leading-tight">Home Screen Middle Feed</p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">300 × 300</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* 3. Position (Order) & Action URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                    <span>Position (Order) *</span>
                    <span className="text-[10.5px] font-mono text-emerald-700 font-semibold">
                      Slide #{createForm.order}
                    </span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={createForm.order}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        order: Math.max(1, parseInt(e.target.value) || 1),
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-stone-200 rounded-xl focus:ring-2 focus:ring-[#0b2920] focus:outline-none font-mono"
                  />
                  <span className="text-[10px] text-slate-400 block">
                    Display position (1 = First slide)
                  </span>
                </div>

                {/* <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-800">
                    Click Link / Route (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. /booking/driver"
                    value={createForm.actionUrl}
                    onChange={(e) => setCreateForm({ ...createForm, actionUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-stone-200 rounded-xl focus:ring-2 focus:ring-[#0b2920] focus:outline-none font-mono"
                  />
                  <span className="text-[10px] text-slate-400 block">
                    Redirect destination when tapped
                  </span>
                </div> */}
              </div>

              {/* 4. Banner Image (Compact File Upload Only) */}
              <div className="space-y-1.5 pt-1 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    Banner Image *
                  </label>
                  <span className="text-[10px] font-mono font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    📐 {createForm.section === 'intro_screen' ? '1000 × 667 px' : createForm.section === 'home_hero' ? '717 × 297 px' : '300 × 300 px'}
                  </span>
                </div>

                <input
                  type="file"
                  ref={modalFileInputRef}
                  accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
                  onChange={(e) => handleModalFileSelect(e.target.files)}
                  className="hidden"
                />

                {createImagePreview ? (
                  <div className="border border-stone-200 rounded-xl p-2 bg-stone-50/70 flex items-center gap-3">
                    <img
                      src={createImagePreview}
                      alt="Banner Preview"
                      className="w-16 h-11 rounded-lg object-cover border border-stone-200 bg-slate-900 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {createImageFile?.name || 'Selected image'}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {createImageFile ? `${(createImageFile.size / 1024).toFixed(1)} KB` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => modalFileInputRef.current?.click()}
                        className="text-xs font-semibold px-2.5 py-1 bg-white border border-stone-200 hover:border-stone-300 rounded-lg text-slate-700 hover:text-slate-900 shadow-2xs cursor-pointer"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateImageFile(null);
                          setCreateImagePreview(null);
                        }}
                        className="text-xs font-semibold px-2 py-1 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsModalDragOver(true);
                    }}
                    onDragLeave={() => setIsModalDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsModalDragOver(false);
                      handleModalFileSelect(e.dataTransfer.files);
                    }}
                    onClick={() => modalFileInputRef.current?.click()}
                    className={`border border-dashed rounded-xl px-3.5 py-2.5 cursor-pointer transition-all flex items-center justify-between gap-3 ${isModalDragOver
                      ? 'border-emerald-600 bg-emerald-50/60'
                      : 'border-stone-300 hover:border-emerald-600/70 bg-stone-50/50 hover:bg-emerald-50/20'
                      }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-emerald-800 shadow-2xs shrink-0">
                        <UploadCloud className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          Choose image file or drag here
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          PNG, JPG, WEBP, GIF (Max 10 MB)
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        modalFileInputRef.current?.click();
                      }}
                      className="px-3 py-1 bg-white hover:bg-stone-50 border border-stone-200 hover:border-stone-300 rounded-lg text-xs font-semibold text-slate-700 shadow-2xs shrink-0 cursor-pointer"
                    >
                      Browse
                    </button>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2.5 bg-[#0b2920] hover:bg-[#064233] text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-50 cursor-pointer flex items-center gap-2 transition-all"
                >
                  {isUploading ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Banner...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Upload Banner</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. DELETE CONFIRMATION DIALOG */}
      {bannerToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl border border-stone-200 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-5 h-5" />
            </div>

            <h3 className="text-base font-bold text-slate-900">
              Delete Banner
            </h3>

            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Are you sure you want to remove this banner image? It will no longer appear in the User mobile app.
            </p>

            {/* Banner Quick Item Preview */}
            <div className="my-4 p-3 bg-stone-50 border border-stone-200/80 rounded-xl flex items-center gap-3 text-left">
              <img
                src={bannerToDelete.imageUrl}
                alt=""
                className="w-14 h-11 rounded-lg object-cover border border-stone-200 shrink-0 bg-slate-900"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=400&q=80';
                }}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate">
                  Slide #{bannerToDelete.order}
                </p>
                <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                  {bannerToDelete.actionUrl ? bannerToDelete.actionUrl : (bannerToDelete.imageUrl.split('/').pop() || 'banner-image.jpg')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setBannerToDelete(null)}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs hover:shadow transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
