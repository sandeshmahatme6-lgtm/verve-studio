import { useState } from 'react';
import { Feather, Image as ImageIcon, RotateCcw } from 'lucide-react';
import { StoryWriterTab } from './components/StoryWriterTab';
import { TextToPhotoTab } from './components/TextToPhotoTab';
import type { StudioTab } from './types/studio';

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('story');
  const [storyResetSignal, setStoryResetSignal] = useState(0);
  const [photoResetSignal, setPhotoResetSignal] = useState(0);

  function handleResetActiveWorkspace() {
    if (activeTab === 'story') {
      setStoryResetSignal((prev) => prev + 1);
    } else {
      setPhotoResetSignal((prev) => prev + 1);
    }
  }

  return (
    <div className="min-h-screen bg-[#090A0F] text-[#F4F5F7] flex flex-col">
      {/* Top Bar Contract: 3 clean single-line zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#090A0F]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            className="font-display text-lg font-bold tracking-tight text-[#F4F5F7] whitespace-nowrap shrink-0"
          >
            Verve Studio
          </a>

          <nav aria-label="Workspace tools" className="hidden sm:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('story')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'story'
                  ? 'text-[#F4F5F7] underline decoration-amber-400 decoration-2 underline-offset-8'
                  : 'text-[#9499A6] hover:text-[#F4F5F7]'
              }`}
            >
              AI Story Writer
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('photo')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'photo'
                  ? 'text-[#F4F5F7] underline decoration-amber-400 decoration-2 underline-offset-8'
                  : 'text-[#9499A6] hover:text-[#F4F5F7]'
              }`}
            >
              Text to Photo
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleResetActiveWorkspace}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#171923] hover:bg-[#1E212E] border border-white/[0.08] px-3.5 py-2 text-xs font-medium text-[#E2E4E9] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#9499A6]" />
              <span>New Draft</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Studio Intro & Primary 2-Tab Segmented Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-2 border-b border-white/[0.06]">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F5F7] text-balance">
              {activeTab === 'story'
                ? 'Write multilingual stories & video scripts'
                : 'Generate high-resolution creator visuals'}
            </h1>
            <p className="text-sm sm:text-[15px] text-[#9499A6] leading-relaxed">
              {activeTab === 'story'
                ? 'Craft YouTube scripts, Reels hooks, and short stories in English, Hindi, Telugu, or Marathi.'
                : 'Create unlimited Square, Reels, and YouTube visuals instantly with direct one-click download.'}
            </p>
          </div>

          {/* 2 Working Studio Tabs */}
          <div
            role="tablist"
            aria-label="Creator Studio Modes"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#11131B] border border-white/[0.08] shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'story'}
              onClick={() => setActiveTab('story')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                activeTab === 'story'
                  ? 'bg-[#1C202E] text-[#F4F5F7] border border-white/[0.08]'
                  : 'text-[#9499A6] hover:text-[#F4F5F7] border border-transparent'
              }`}
            >
              <Feather className={`w-4 h-4 ${activeTab === 'story' ? 'text-amber-400' : ''}`} />
              <span>AI Story Writer</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'photo'}
              onClick={() => setActiveTab('photo')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                activeTab === 'photo'
                  ? 'bg-[#1C202E] text-[#F4F5F7] border border-white/[0.08]'
                  : 'text-[#9499A6] hover:text-[#F4F5F7] border border-transparent'
              }`}
            >
              <ImageIcon className={`w-4 h-4 ${activeTab === 'photo' ? 'text-amber-400' : ''}`} />
              <span>Text to Photo</span>
            </button>
          </div>
        </div>

        {/* Keep both tabs mounted so user drafts & previews aren't lost on tab switch */}
        <section
          role="tabpanel"
          aria-hidden={activeTab !== 'story'}
          className={activeTab === 'story' ? 'block' : 'hidden'}
        >
          <StoryWriterTab resetSignal={storyResetSignal} />
        </section>

        <section
          role="tabpanel"
          aria-hidden={activeTab !== 'photo'}
          className={activeTab === 'photo' ? 'block' : 'hidden'}
        >
          <TextToPhotoTab resetSignal={photoResetSignal} />
        </section>
      </main>
    </div>
  );
}
