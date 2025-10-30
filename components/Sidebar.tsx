
import React, { useRef, useState } from 'react';
import type { StudioConfig, AspectRatio, OutputFormat, Quality, UploadedFile, Concept, Preset, EditorAspectRatio, CameraAngle } from '../types';
import {
  CameraIcon, MoonIcon, SunIcon, GlobeIcon, HistoryIcon, WandIcon, StarIcon, LightbulbIcon, UserIcon, DnaIcon, TshirtIcon, TrashIcon, SparklesIcon, ChevronDownIcon, MagnifyingGlassIcon, ScissorsIcon, MagicWandIcon, RocketIcon, PencilSquareIcon
} from './icons';

type ActiveTab = 'studio' | 'analyzer' | 'extractor' | 'remover' | 'enhancer' | 'editor';

interface SidebarProps {
  config: StudioConfig;
  setConfig: React.Dispatch<React.SetStateAction<StudioConfig>>;
  onGenerate: () => void;
  isLoading: boolean;
  theme: 'light' | 'dark';
  setTheme: React.Dispatch<React.SetStateAction<'light' | 'dark'>>;
  characterImages: UploadedFile[];
  sketchImages: UploadedFile[];
  contextImage: UploadedFile | null;
  handleFileSelect: (files: FileList | null, type: 'character' | 'sketch' | 'context') => void;
  removeImage: (index: number, type: 'character' | 'sketch' | 'context') => void;
  onReset: () => void;
  concepts: Concept[];
  onApplyPreset: (preset: Preset) => void;
  isPostProcessingDisabled: boolean;
  activeTab: ActiveTab;
  setActiveTab: React.Dispatch<React.SetStateAction<ActiveTab>>;
  analysisImage: UploadedFile | null;
  handleAnalysisFileSelect: (files: FileList | null) => void;
  removeAnalysisImage: () => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  onAnalysisReset: () => void;
  // Extractor Props
  extractorImage: UploadedFile | null;
  handleExtractorFileSelect: (files: FileList | null) => void;
  removeExtractorImage: () => void;
  onExtract: () => void;
  isExtracting: boolean;
  onExtractorReset: () => void;
  extractorDescription: string;
  setExtractorDescription: React.Dispatch<React.SetStateAction<string>>;
  extractorStyle: 'Trải phẳng' | 'Treo trên móc' | 'Manocanh Vô hình';
  setExtractorStyle: React.Dispatch<React.SetStateAction<'Trải phẳng' | 'Treo trên móc' | 'Manocanh Vô hình'>>;
  // Remover Props
  removerImage: UploadedFile | null;
  handleRemoverFileSelect: (files: FileList | null) => void;
  removeRemoverImage: () => void;
  onProcessRemover: () => void;
  isRemoving: boolean;
  onRemoverReset: () => void;
  removerEditMode: 'watermark' | 'object';
  setRemoverEditMode: React.Dispatch<React.SetStateAction<'watermark' | 'object'>>;
  removerObjectRemovalMode: 'mask' | 'prompt';
  setRemoverObjectRemovalMode: React.Dispatch<React.SetStateAction<'mask' | 'prompt'>>;
  removerObjectPrompt: string;
  setRemoverObjectPrompt: React.Dispatch<React.SetStateAction<string>>;
  // Enhancer Props
  enhancerImage: UploadedFile | null;
  handleEnhancerFileSelect: (files: FileList | null) => void;
  onEnhancerReset: () => void;
  onEnhance: () => void;
  isEnhancing: boolean;
  enhancerTask: 'enhance' | 'color' | 'studio' | 'natural' | 'skin';
  setEnhancerTask: React.Dispatch<React.SetStateAction<'enhance' | 'color' | 'studio' | 'natural' | 'skin'>>;
  enhancerQuality: '2K' | '4K' | '8K' | '10K';
  setEnhancerQuality: React.Dispatch<React.SetStateAction<'2K' | '4K' | '8K' | '10K'>>;
  enhancerStyle: 'natural' | 'cinematic' | 'studio' | 'soft' | 'landscape';
  setEnhancerStyle: React.Dispatch<React.SetStateAction<'natural' | 'cinematic' | 'studio' | 'soft' | 'landscape'>>;
  enhancerPrompt: string;
  onGenerateEnhancerPrompt: () => void;
  // Editor Props
  editorImage: UploadedFile | null;
  handleEditorFileSelect: (files: FileList | null) => void;
  removeEditorImage: () => void;
  onEditImage: () => void;
  isEditing: boolean;
  onEditorReset: () => void;
  editorPrompt: string;
  setEditorPrompt: React.Dispatch<React.SetStateAction<string>>;
  editorAccessoryImages: UploadedFile[];
  handleEditorAccessoryFileSelect: (files: FileList | null) => void;
  removeEditorAccessoryImage: (index: number) => void;
  editorAspectRatio: EditorAspectRatio;
  setEditorAspectRatio: React.Dispatch<React.SetStateAction<EditorAspectRatio>>;
  // Angle Props
  angles: CameraAngle[];
  onApplyAngle: (angle: CameraAngle) => void;
  activePresetName: string | null;
  activeAngleName: string | null;
}

const Section: React.FC<{ icon: React.ReactNode; title: string; subtitle?: string; children: React.ReactNode; }> = ({ icon, title, subtitle, children }) => (
  <div className="mb-6">
    <div className="flex items-center gap-3 mb-4">
      <div className="text-blue-500 dark:text-blue-400">{icon}</div>
      <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">{title}</h2>
      {subtitle && <span className="text-sm text-gray-500">{subtitle}</span>}
    </div>
    <div className="space-y-4">{children}</div>
  </div>
);

const ImageUpload: React.FC<{ text: string; onFileSelect: (files: FileList | null) => void; multiple?: boolean }> = ({ text, onFileSelect, multiple = false }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    return (
        <>
            <input
                type="file"
                ref={inputRef}
                multiple={multiple}
                accept="image/png, image/jpeg, image/webp"
                onChange={(e) => onFileSelect(e.target.files)}
                className="hidden"
            />
            <div 
                onClick={() => inputRef.current?.click()}
                className="flex items-center justify-center w-full p-4 text-center bg-gray-100 border-2 border-dashed rounded-lg cursor-pointer border-gray-400 dark:bg-gray-800 dark:border-gray-600 hover:border-blue-500 hover:bg-gray-200 dark:hover:bg-gray-700"
            >
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">{text}</span>
            </div>
        </>
    );
};

const ImagePreview: React.FC<{ file: UploadedFile; onRemove: () => void }> = ({ file, onRemove }) => (
    <div className="relative aspect-square">
        <img src={file.dataUrl} alt={file.name} className="object-cover w-full h-full rounded-lg" />
        <button
            onClick={onRemove}
            className="absolute top-1 right-1 p-0.5 bg-black/50 text-white rounded-full hover:bg-black/80 transition-colors"
            aria-label="Remove image"
        >
            <TrashIcon className="w-4 h-4" />
        </button>
    </div>
);


const Switch: React.FC<{ checked: boolean; onChange: (checked: boolean) => void; }> = ({ checked, onChange }) => (
    <button
        type="button"
        className={`${checked ? 'bg-blue-600' : 'bg-gray-400 dark:bg-gray-600'} relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-800`}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
    >
        <span
            aria-hidden="true"
            className={`${checked ? 'translate-x-5' : 'translate-x-0'} pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
        />
    </button>
);


const ToggleButtonGroup = <T extends string,>({ label, options, selected, onSelect }: { label: string, options: T[], selected: T, onSelect: (value: T) => void }) => (
    <div>
        <label className="block mb-2 text-sm font-medium text-gray-600 dark:text-gray-300">{label}</label>
        <div className="grid grid-cols-4 gap-2">
            {options.map(option => (
                <button
                    key={option}
                    onClick={() => onSelect(option)}
                    className={`px-3 py-2 text-sm rounded-md transition-colors ${selected === option ? 'bg-blue-600 text-white font-semibold' : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'}`}
                >
                    {option}
                </button>
            ))}
        </div>
    </div>
);

const ConceptAccordion: React.FC<{
    concept: Concept;
    onApplyPreset: (preset: Preset) => void;
    disabled: boolean;
    activePresetName: string | null;
}> = ({ concept, onApplyPreset, disabled, activePresetName }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="bg-gray-100 dark:bg-gray-800 rounded-lg">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center p-3 text-left"
                aria-expanded={isOpen}
                aria-controls={`concept-presets-${concept.concept_name.replace(/\s+/g, '-')}`}
            >
                <div>
                    <h3 className="font-semibold text-base text-gray-900 dark:text-white">{concept.concept_name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{concept.category}</p>
                </div>
                <ChevronDownIcon className={`w-5 h-5 text-gray-500 dark:text-gray-400 transform transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div id={`concept-presets-${concept.concept_name.replace(/\s+/g, '-')}`} className="p-3 pt-0">
                    <div className="overflow-y-auto max-h-48 pr-2">
                        <div className="grid grid-cols-1 gap-y-0">
                            {concept.presets.map((preset, index) => (
                                <button
                                    key={preset.name}
                                    onClick={() => onApplyPreset(preset)}
                                    disabled={disabled}
                                    className={`w-full text-left py-1 text-sm rounded-md transition-colors
                                        ${activePresetName === preset.name
                                            ? 'text-blue-400 font-bold cursor-wait'
                                            : 'text-amber-500 dark:text-amber-400 hover:text-white font-medium'
                                        }
                                        ${disabled && activePresetName !== preset.name ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}
                                    `}
                                >
                                    {index + 1}. {preset.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const PostProcessingPanel: React.FC<{
    concepts: Concept[];
    onApplyPreset: (preset: Preset) => void;
    disabled: boolean;
    activePresetName: string | null;
}> = ({ concepts, onApplyPreset, disabled, activePresetName }) => {
    return (
        <div className="bg-white dark:bg-gray-900/70 rounded-xl border border-gray-300 dark:border-gray-700 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-4">
                <SparklesIcon className="w-6 h-6 text-purple-500 dark:text-purple-400" />
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Tạo hậu kì: Concept</h2>
            </div>
            <div className="grid grid-cols-2 gap-1">
                {concepts.map(concept => (
                    <ConceptAccordion
                        key={concept.concept_name}
                        concept={concept}
                        onApplyPreset={onApplyPreset}
                        disabled={disabled}
                        activePresetName={activePresetName}
                    />
                ))}
            </div>
        </div>
    );
};

const CameraAnglePanel: React.FC<{
    angles: CameraAngle[];
    onApplyAngle: (angle: CameraAngle) => void;
    disabled: boolean;
    activeAngleName: string | null;
}> = ({ angles, onApplyAngle, disabled, activeAngleName }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="bg-white dark:bg-gray-900/70 rounded-xl border border-gray-300 dark:border-gray-700 p-4 backdrop-blur-sm">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center text-left mb-4"
                aria-expanded={isOpen}
            >
                <div className="flex items-center gap-3">
                    <CameraIcon className="w-6 h-6 text-green-500 dark:text-green-400" />
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Góc Chụp Hậu Kỳ</h2>
                </div>
                <ChevronDownIcon className={`w-5 h-5 text-gray-500 dark:text-gray-400 transform transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="overflow-y-auto max-h-32 pr-2 grid grid-cols-2 gap-y-0 gap-x-4">
                    {angles.map(angle => (
                        <button
                            key={angle.name}
                            onClick={() => onApplyAngle(angle)}
                            disabled={disabled}
                            className={`w-full text-left py-1 text-sm rounded-md transition-colors
                                ${activeAngleName === angle.name
                                    ? 'text-blue-400 font-bold cursor-wait'
                                    : 'text-amber-500 dark:text-amber-400 hover:text-white font-medium'
                                }
                                ${disabled && activeAngleName !== angle.name ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}
                            `}
                        >
                            {angle.name}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

const ExtractorStyleChips = ({ selected, onSelect }: { selected: string, onSelect: (value: any) => void }) => {
    const options = ['Trải phẳng', 'Treo trên móc', 'Manocanh Vô hình'];
    return (
        <div className="flex flex-wrap gap-2">
            {options.map(option => (
                <button
                    key={option}
                    onClick={() => onSelect(option)}
                    className={`px-4 py-2 text-sm rounded-full transition-colors font-medium ${selected === option ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'}`}
                >
                    {option}
                </button>
            ))}
        </div>
    );
};

const AspectRatioSelector: React.FC<{
    label: string;
    options: string[];
    selected: string;
    onSelect: (value: any) => void;
}> = ({ label, options, selected, onSelect }) => (
    <div>
        <label className="block mb-2 text-sm font-medium text-gray-600 dark:text-gray-300">{label}</label>
        <select
            value={selected}
            onChange={(e) => onSelect(e.target.value)}
            className="w-full p-2.5 text-sm bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
        >
            {options.map(option => (
                <option key={option} value={option}>{option}</option>
            ))}
        </select>
    </div>
);


export function Sidebar({
    config, setConfig, onGenerate, isLoading, theme, setTheme,
    characterImages, sketchImages, contextImage, handleFileSelect, removeImage,
    onReset, concepts, onApplyPreset, isPostProcessingDisabled, activeTab, setActiveTab,
    analysisImage, handleAnalysisFileSelect, removeAnalysisImage, onAnalyze, isAnalyzing, onAnalysisReset,
    extractorImage, handleExtractorFileSelect, removeExtractorImage, onExtract,
    isExtracting, onExtractorReset, extractorDescription, setExtractorDescription,
    extractorStyle, setExtractorStyle,
    removerImage, handleRemoverFileSelect, removeRemoverImage, onProcessRemover, isRemoving,
    onRemoverReset, removerEditMode, setRemoverEditMode, removerObjectRemovalMode,
    setRemoverObjectRemovalMode, removerObjectPrompt, setRemoverObjectPrompt,
    enhancerImage, handleEnhancerFileSelect, onEnhancerReset, onEnhance, isEnhancing,
    enhancerTask, setEnhancerTask, enhancerQuality, setEnhancerQuality, enhancerStyle,
    setEnhancerStyle, enhancerPrompt, onGenerateEnhancerPrompt,
    editorImage, handleEditorFileSelect, removeEditorImage, onEditImage, isEditing,
    onEditorReset, editorPrompt, setEditorPrompt, editorAccessoryImages,
    handleEditorAccessoryFileSelect, removeEditorAccessoryImage, editorAspectRatio, setEditorAspectRatio,
    angles, onApplyAngle, activePresetName, activeAngleName
}: SidebarProps) {
  
  const updateConfig = <K extends keyof StudioConfig,>(key: K, value: StudioConfig[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };
  
  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const NavButton: React.FC<{ tabName: ActiveTab; children: React.ReactNode; }> = ({ tabName, children }) => (
    <button
      onClick={() => setActiveTab(tabName)}
      className={`flex-1 flex flex-col items-center gap-2 p-2 text-xs transition-colors ${
        activeTab === tabName
          ? 'text-blue-600 border-b-2 border-blue-600 dark:text-blue-400 dark:border-blue-400'
          : 'text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400'
      }`}
    >
      {children}
    </button>
  );

  return (
    <aside className="w-full md:w-[440px] md:h-screen flex-shrink-0 bg-gray-100 dark:bg-[#1F2937] text-gray-800 dark:text-gray-300 flex flex-col p-4 overflow-y-auto">
      <header className="flex-shrink-0">
        <div className="flex items-center justify-between pb-4">
          <h1 className="text-lg font-bold text-black dark:text-white">AI Studio V1.8</h1>
          <div className="flex items-center gap-4 text-gray-500 dark:text-gray-400">
            <button onClick={toggleTheme} className="hover:text-black dark:hover:text-white">
              {theme === 'dark' ? <MoonIcon className="w-5 h-5" /> : <SunIcon className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-1 cursor-pointer hover:text-black dark:hover:text-white">
              <GlobeIcon className="w-5 h-5" />
              <span className="text-sm">Tiếng Việt</span>
            </div>
          </div>
        </div>

        <nav className="flex justify-center my-4 border-b border-gray-300 dark:border-gray-700">
          <NavButton tabName="studio">
            <WandIcon className="w-5 h-5" /> Studio
          </NavButton>
          <NavButton tabName="analyzer">
            <MagnifyingGlassIcon className="w-5 h-5" /> Phân tích
          </NavButton>
          <NavButton tabName="extractor">
            <ScissorsIcon className="w-5 h-5" /> Tách Đồ
          </NavButton>
          <NavButton tabName="remover">
            <MagicWandIcon className="w-5 h-5" /> Xóa
          </NavButton>
           <NavButton tabName="enhancer">
            <RocketIcon className="w-5 h-5" /> Nâng Cấp
          </NavButton>
           <NavButton tabName="editor">
            <PencilSquareIcon className="w-5 h-5" /> Editor
          </NavButton>
        </nav>
      </header>
      
      {activeTab === 'studio' && (
        <>
            <div className="flex-grow p-1 overflow-y-auto">
                <Section icon={<StarIcon className="w-6 h-6"/>} title="Tính năng">
                    <ul className="text-sm text-gray-600 list-disc list-inside dark:text-gray-400 space-y-1">
                        <li>Tạo kiểu dáng vật thể theo bất kỳ thể nào từ bản phác thảo.</li>
                        <li>Sử dụng nhiều Preset chuyên nghiệp.</li>
                        <li>Preset Controller v3 cho đầu ra ảnh 8K.</li>
                    </ul>
                </Section>

                <Section icon={<UserIcon className="w-6 h-6"/>} title="Nhân vật">
                    <ImageUpload text="Tải ảnh tham chiếu" onFileSelect={(files) => handleFileSelect(files, 'character')} multiple={true} />
                    <div className="grid grid-cols-3 gap-2">
                        {characterImages.map((file, index) => (
                            <ImagePreview key={index} file={file} onRemove={() => removeImage(index, 'character')} />
                        ))}
                    </div>
                    <textarea
                        value={config.characterDescription}
                        onChange={e => updateConfig('characterDescription', e.target.value)}
                        placeholder="HOẶC mô tả nhân vật (VD: một phụ nữ châu Á, 30 tuổi...)"
                        rows={2}
                        className="w-full p-3 text-sm bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <div className="flex items-center justify-between p-3 bg-gray-200 rounded-lg dark:bg-gray-900/50">
                        <div className="flex items-center gap-2 font-semibold text-black dark:text-white">
                            <DnaIcon className="w-5 h-5 text-blue-500 dark:text-blue-400" />
                            <span>Khóa DNA Nhân vật</span>
                        </div>
                        <Switch checked={config.lockDna} onChange={checked => updateConfig('lockDna', checked)} />
                    </div>
                </Section>

                <Section icon={<TshirtIcon className="w-6 h-6"/>} title="Bản phác thảo / Phong cách" subtitle="(Tùy chọn)">
                    <ImageUpload text="Tải ảnh phác thảo, phong cách" onFileSelect={(files) => handleFileSelect(files, 'sketch')} multiple={true} />
                    <div className="grid grid-cols-3 gap-2">
                        {sketchImages.map((file, index) => (
                            <ImagePreview key={index} file={file} onRemove={() => removeImage(index, 'sketch')} />
                        ))}
                    </div>
                    <textarea
                        value={config.sketchDescription}
                        onChange={e => updateConfig('sketchDescription', e.target.value)}
                        placeholder="HOẶC mô tả phong cách (VD: tranh sơn dầu, nghệ thuật anime...)"
                        rows={2}
                        className="w-full p-3 text-sm bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                    />
                </Section>
                
                <Section icon={<CameraIcon className="w-6 h-6"/>} title="Bối cảnh">
                    {contextImage ? (
                        <ImagePreview file={contextImage} onRemove={() => removeImage(0, 'context')} />
                    ) : (
                        <ImageUpload text="Tải ảnh bối cảnh" onFileSelect={(files) => handleFileSelect(files, 'context')} />
                    )}
                    <textarea
                        value={config.contextDescription}
                        onChange={e => updateConfig('contextDescription', e.target.value)}
                        placeholder="HOẶC mô tả bối cảnh (một dòng một ảnh, VD: Đứng trước tường graffiti...)"
                        rows={3}
                        className="w-full p-3 text-sm bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                    />
                </Section>

                <Section icon={<LightbulbIcon className="w-6 h-6"/>} title="Chỉ dẫn chung" subtitle="(Tùy chọn)">
                    <textarea
                        value={config.generalInstructions}
                        onChange={e => updateConfig('generalInstructions', e.target.value)}
                        placeholder="VD: mỉm cười, nhìn thẳng vào máy ảnh..."
                        rows={2}
                        className="w-full p-3 text-sm bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                    />
                </Section>

                <ToggleButtonGroup
                    label="Tỷ lệ khung hình"
                    options={["Auto", "9:16", "16:9", "3:4", "4:3", "1:1"]}
                    selected={config.aspectRatio}
                    onSelect={v => updateConfig('aspectRatio', v as AspectRatio)}
                />
                
                <div className="mt-4">
                <ToggleButtonGroup
                    label="Định dạng đầu ra"
                    options={["PNG", "JPG", "WEBP"]}
                    selected={config.outputFormat}
                    onSelect={v => updateConfig('outputFormat', v as OutputFormat)}
                />
                </div>

                <div className="mt-4">
                    <label className="block mb-2 text-sm font-medium text-gray-600 dark:text-gray-300">Chất lượng</label>
                    <div className="flex flex-col gap-2">
                        {(["DCI 4K", "8K", "10K"] as Quality[]).map(q => (
                            <button
                                key={q}
                                onClick={() => updateConfig('quality', q)}
                                className={`w-full p-2.5 text-sm rounded-md transition-colors ${config.quality === q ? 'bg-blue-600 text-white font-semibold' : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'}`}
                            >{q}</button>
                        ))}
                    </div>
                </div>

                <div className="mt-6">
                    <label className="block mb-2 text-sm font-semibold text-gray-800 dark:text-gray-200">Prompt Tích cực</label>
                    <textarea
                        value={config.positivePrompt}
                        onChange={e => updateConfig('positivePrompt', e.target.value)}
                        rows={5}
                        className="w-full p-3 text-xs bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>

                <div className="mt-4">
                    <label className="block mb-2 text-sm font-semibold text-gray-800 dark:text-gray-200">Prompt Tiêu cực</label>
                    <textarea
                        value={config.negativePrompt}
                        onChange={e => updateConfig('negativePrompt', e.target.value)}
                        rows={5}
                        className="w-full p-3 text-xs bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>
            </div>
            <footer className="flex-shrink-0 pt-4 border-t border-gray-300 dark:border-gray-700">
                <div className="flex gap-4">
                    <button 
                        onClick={onGenerate}
                        disabled={isLoading}
                        className="flex items-center justify-center w-full gap-2 px-4 py-3 font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed"
                    >
                        <WandIcon className="w-5 h-5"/>
                        {isLoading ? 'Đang tạo...' : 'Tạo ảnh Studio'}
                    </button>
                    <button onClick={onReset} className="flex items-center justify-center gap-2 px-4 py-3 font-bold bg-gray-200 rounded-lg text-gray-800 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-50 dark:hover:bg-gray-500">
                        <HistoryIcon className="w-5 h-5"/>
                        Làm lại
                    </button>
                </div>
                <div className="mt-4">
                    <PostProcessingPanel 
                        concepts={concepts}
                        onApplyPreset={onApplyPreset}
                        disabled={isPostProcessingDisabled}
                        activePresetName={activePresetName}
                    />
                </div>
                <div className="mt-4">
                  <CameraAnglePanel 
                      angles={angles}
                      onApplyAngle={onApplyAngle}
                      disabled={isPostProcessingDisabled}
                      activeAngleName={activeAngleName}
                  />
                </div>
            </footer>
        </>
      )}
      {activeTab === 'analyzer' && (
        <>
            <div className="flex-grow p-1 overflow-y-auto">
                <Section icon={<MagnifyingGlassIcon className="w-6 h-6"/>} title="Phân tích hình ảnh">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Tải lên một hình ảnh để nhận được một phân tích chi tiết từ AI.
                    </p>
                    {analysisImage ? (
                        <ImagePreview file={analysisImage} onRemove={removeAnalysisImage} />
                    ) : (
                        <ImageUpload text="Tải lên hình ảnh để phân tích" onFileSelect={handleAnalysisFileSelect} />
                    )}
                </Section>
            </div>
            <footer className="flex-shrink-0 pt-4 border-t border-gray-300 dark:border-gray-700">
                <div className="flex gap-4">
                    <button
                        onClick={onAnalyze}
                        disabled={isAnalyzing || !analysisImage}
                        className="flex items-center justify-center w-full gap-2 px-4 py-3 font-bold text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:bg-green-800 disabled:cursor-not-allowed"
                    >
                        <MagnifyingGlassIcon className="w-5 h-5"/>
                        {isAnalyzing ? 'Đang phân tích...' : 'Phân tích ảnh'}
                    </button>
                    <button onClick={onAnalysisReset} className="flex items-center justify-center gap-2 px-4 py-3 font-bold bg-gray-200 rounded-lg text-gray-800 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-50 dark:hover:bg-gray-500">
                        <HistoryIcon className="w-5 h-5"/>
                        Làm lại
                    </button>
                </div>
            </footer>
        </>
      )}
      {activeTab === 'extractor' && (
        <>
          <div className="flex-grow p-1 overflow-y-auto">
            <Section icon={<ScissorsIcon className="w-6 h-6"/>} title="Tách vật phẩm">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Tải lên một hình ảnh để AI tự động tách vật phẩm, xóa người và nền, sau đó hoàn thiện sản phẩm.
                </p>
            </Section>

            <Section icon={<CameraIcon className="w-6 h-6"/>} title="1. Tải lên Ảnh Gốc">
                {extractorImage ? (
                    <ImagePreview file={extractorImage} onRemove={removeExtractorImage} />
                ) : (
                    <ImageUpload text="Tải lên hình ảnh sản phẩm" onFileSelect={handleExtractorFileSelect} />
                )}
            </Section>
            
            <Section icon={<LightbulbIcon className="w-6 h-6"/>} title="2. Mô tả Vật phẩm (Khuyên dùng)">
                <textarea
                    value={extractorDescription}
                    onChange={e => setExtractorDescription(e.target.value)}
                    placeholder="Ví dụ: chiếc váy hoa màu xanh ở trung tâm ảnh"
                    rows={3}
                    className="w-full p-3 text-sm bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                />
            </Section>

            <Section icon={<TshirtIcon className="w-6 h-6"/>} title="3. Chọn Kiểu Hiển thị">
                <ExtractorStyleChips selected={extractorStyle} onSelect={setExtractorStyle} />
            </Section>

          </div>
          <footer className="flex-shrink-0 pt-4 border-t border-gray-300 dark:border-gray-700">
              <div className="flex gap-4">
                  <button
                      onClick={onExtract}
                      disabled={isExtracting || !extractorImage}
                      className="flex items-center justify-center w-full gap-2 px-4 py-3 font-bold text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed"
                  >
                      <ScissorsIcon className="w-5 h-5"/>
                      {isExtracting ? 'Đang tách...' : 'Tách & Hoàn Thiện'}
                  </button>
                  <button onClick={onExtractorReset} className="flex items-center justify-center gap-2 px-4 py-3 font-bold bg-gray-200 rounded-lg text-gray-800 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-50 dark:hover:bg-gray-500">
                      <HistoryIcon className="w-5 h-5"/>
                      Làm lại
                  </button>
              </div>
          </footer>
        </>
      )}
      {activeTab === 'remover' && (
        <>
            <div className="flex-grow p-1 overflow-y-auto">
                <Section icon={<MagicWandIcon className="w-6 h-6" />} title="Xóa Đối tượng & Watermark">
                     <p className="text-sm text-gray-600 dark:text-gray-400">
                        Xóa các đối tượng, văn bản hoặc logo không mong muốn khỏi hình ảnh của bạn.
                    </p>
                </Section>
                 <Section icon={<CameraIcon className="w-6 h-6"/>} title="1. Tải lên Ảnh Gốc">
                    {removerImage ? (
                        <ImagePreview file={removerImage} onRemove={removeRemoverImage} />
                    ) : (
                        <ImageUpload text="Tải lên hình ảnh để chỉnh sửa" onFileSelect={handleRemoverFileSelect} />
                    )}
                </Section>
                <Section icon={<SparklesIcon className="w-6 h-6" />} title="2. Chọn chế độ">
                     <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={() => setRemoverEditMode('object')}
                            disabled={isRemoving}
                            className={`p-3 text-sm rounded-md transition-colors font-medium text-center ${removerEditMode === 'object' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'}`}
                        >
                            Xóa Đối tượng
                        </button>
                        <button
                             onClick={() => setRemoverEditMode('watermark')}
                             disabled={isRemoving}
                             className={`p-3 text-sm rounded-md transition-colors font-medium text-center ${removerEditMode === 'watermark' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'}`}
                        >
                            Xóa Watermark/Text
                        </button>
                    </div>
                </Section>

                {removerEditMode === 'object' && (
                    <Section icon={<LightbulbIcon className="w-6 h-6"/>} title="3. Chọn đối tượng">
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                onClick={() => setRemoverObjectRemovalMode('mask')}
                                disabled={isRemoving}
                                className={`p-3 text-sm rounded-md transition-colors font-medium text-center ${removerObjectRemovalMode === 'mask' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'}`}
                            >
                                Vẽ để chọn
                            </button>
                            <button
                                onClick={() => setRemoverObjectRemovalMode('prompt')}
                                disabled={isRemoving}
                                className={`p-3 text-sm rounded-md transition-colors font-medium text-center ${removerObjectRemovalMode === 'prompt' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'}`}
                            >
                                Dùng văn bản
                            </button>
                        </div>

                         {removerObjectRemovalMode === 'prompt' && (
                            <textarea
                                value={removerObjectPrompt}
                                onChange={(e) => setRemoverObjectPrompt(e.target.value)}
                                placeholder="VD: 'xóa người đàn ông mặc áo đỏ'"
                                rows={3}
                                className="w-full p-3 mt-2 text-sm bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                                disabled={isRemoving}
                            />
                        )}
                        {removerObjectRemovalMode === 'mask' && (
                            <p className="text-sm text-center text-gray-500 dark:text-gray-400 mt-2">
                                Dùng cọ vẽ trên màn hình chính để chọn vùng cần xóa.
                            </p>
                        )}
                    </Section>
                )}
            </div>
             <footer className="flex-shrink-0 pt-4 border-t border-gray-300 dark:border-gray-700">
              <div className="flex gap-4">
                  <button
                      onClick={onProcessRemover}
                      disabled={isRemoving || !removerImage}
                      className="flex items-center justify-center w-full gap-2 px-4 py-3 font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:bg-red-800 disabled:cursor-not-allowed"
                  >
                      <MagicWandIcon className="w-5 h-5"/>
                      {isRemoving ? 'Đang xử lý...' : 'Xóa ngay'}
                  </button>
                  <button onClick={onRemoverReset} className="flex items-center justify-center gap-2 px-4 py-3 font-bold bg-gray-200 rounded-lg text-gray-800 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-50 dark:hover:bg-gray-500">
                      <HistoryIcon className="w-5 h-5"/>
                      Làm lại
                  </button>
              </div>
          </footer>
        </>
      )}
      {activeTab === 'enhancer' && (
        <>
            <div className="flex-grow p-1 overflow-y-auto">
                <Section icon={<RocketIcon className="w-6 h-6" />} title="Nâng Cấp Ảnh Pro">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Sử dụng Imagen 4.0 để nâng cấp ảnh của bạn lên chất lượng siêu thực, khôi phục chi tiết và chỉnh sửa phong cách.
                    </p>
                </Section>

                <Section icon={<CameraIcon className="w-6 h-6" />} title="1. Tải lên Ảnh Gốc">
                    {enhancerImage ? (
                        <ImagePreview file={enhancerImage} onRemove={onEnhancerReset} />
                    ) : (
                        <ImageUpload text="Tải lên hình ảnh để nâng cấp" onFileSelect={handleEnhancerFileSelect} />
                    )}
                </Section>

                <Section icon={<SparklesIcon className="w-6 h-6" />} title="2. Tùy chỉnh nâng cấp">
                    <div className="space-y-4">
                        <div>
                            <p className="mb-2 font-medium text-gray-600 dark:text-gray-300">Mục tiêu xử lý</p>
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                                {[
                                    { id: 'enhance', label: '🪄 Tăng độ nét' },
                                    { id: 'color', label: '🌅 Cân chỉnh' },
                                    { id: 'studio', label: '💎 Chuẩn Studio' },
                                    { id: 'natural', label: '🎞️ Tự nhiên' },
                                    { id: 'skin', label: '🪞 Khôi phục da' }
                                ].map(({ id, label }) => (
                                    <button key={id} onClick={() => setEnhancerTask(id as any)} className={`px-3 py-2 rounded-lg border text-sm transition-colors ${ enhancerTask === id ? "bg-amber-500 text-black border-amber-400 font-semibold" : "bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 border-gray-300 dark:border-gray-600" }`} > {label} </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <p className="mb-2 font-medium text-gray-600 dark:text-gray-300">Mức độ nâng cấp</p>
                            <div className="grid grid-cols-4 gap-2">
                                {['2K', '4K', '8K', '10K'].map((lvl) => (
                                    <button key={lvl} onClick={() => setEnhancerQuality(lvl as any)} className={`px-3 py-2 rounded-lg border text-sm transition-colors ${ enhancerQuality === lvl ? "bg-blue-500 text-white border-blue-400 font-semibold" : "bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 border-gray-300 dark:border-gray-600" }`}> {lvl} </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <p className="mb-2 font-medium text-gray-600 dark:text-gray-300">Phong cách ảnh</p>
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                                {[
                                    { id: 'natural', label: 'Tự nhiên' },
                                    { id: 'cinematic', label: 'Điện ảnh' },
                                    { id: 'studio', label: 'Studio' },
                                    { id: 'soft', label: 'Mềm mại' },
                                    { id: 'landscape', label: 'Phong cảnh' }
                                ].map(({ id, label }) => (
                                    <button key={id} onClick={() => setEnhancerStyle(id as any)} className={`px-3 py-2 rounded-lg border text-sm transition-colors ${ enhancerStyle === id ? "bg-pink-500 text-white border-pink-400 font-semibold" : "bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 border-gray-300 dark:border-gray-600" }`}> {label} </button>
                                ))}
                            </div>
                        </div>
                        <div className="pt-2">
                            <button onClick={onGenerateEnhancerPrompt} className="w-full px-6 py-3 rounded-lg font-bold bg-amber-500 hover:bg-amber-400 text-black transition-colors">
                                ⚙️ Sinh Lệnh Xử Lý
                            </button>
                        </div>
                    </div>
                </Section>
                
                <Section icon={<LightbulbIcon className="w-6 h-6" />} title="3. Lệnh xử lý">
                    <textarea
                        readOnly
                        value={enhancerPrompt || "Lệnh sẽ xuất hiện tại đây sau khi bạn bấm 'Sinh Lệnh Xử Lý'."}
                        rows={6}
                        className="w-full p-3 text-xs bg-gray-200 dark:bg-gray-800 border border-gray-400 dark:border-gray-600 rounded-lg"
                    />
                </Section>
            </div>
            <footer className="flex-shrink-0 pt-4 border-t border-gray-300 dark:border-gray-700">
                <div className="flex gap-4">
                    <button
                        onClick={onEnhance}
                        disabled={isEnhancing || !enhancerPrompt || !enhancerImage}
                        className="flex items-center justify-center w-full gap-2 px-4 py-3 font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:bg-emerald-800 disabled:cursor-not-allowed"
                    >
                        <RocketIcon className="w-5 h-5"/>
                        {isEnhancing ? 'Đang nâng cấp...' : 'Tăng Chất Lượng'}
                    </button>
                    <button onClick={onEnhancerReset} className="flex items-center justify-center gap-2 px-4 py-3 font-bold bg-gray-200 rounded-lg text-gray-800 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-50 dark:hover:bg-gray-500">
                        <HistoryIcon className="w-5 h-5"/>
                        Làm lại
                    </button>
                </div>
            </footer>
        </>
      )}
       {activeTab === 'editor' && (
        <>
            <div className="flex-grow p-1 overflow-y-auto">
                <Section icon={<PencilSquareIcon className="w-6 h-6"/>} title="AI Image Editor">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Dùng văn bản để chỉnh sửa ảnh. Thêm bộ lọc, xóa đối tượng hoặc thay đổi phong cách.
                    </p>
                </Section>

                <Section icon={<CameraIcon className="w-6 h-6"/>} title="1. Tải ảnh lên">
                    {editorImage ? (
                        <ImagePreview file={editorImage} onRemove={removeEditorImage} />
                    ) : (
                        <ImageUpload text="Tải ảnh lên để chỉnh sửa" onFileSelect={handleEditorFileSelect} />
                    )}
                </Section>
                
                <Section icon={<LightbulbIcon className="w-6 h-6"/>} title="2. Chỉ dẫn Chỉnh sửa">
                    <div className="space-y-4">
                        <textarea
                            value={editorPrompt}
                            onChange={e => setEditorPrompt(e.target.value)}
                            placeholder="VD: 'Thêm bộ lọc phim retro', 'Làm cho bầu trời trông như hoàng hôn', 'Xóa người ở hậu cảnh'"
                            rows={4}
                            className="w-full p-3 text-sm bg-gray-100 border border-gray-400 rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                        />
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                                HOẶC tải lên ảnh trang phục, phụ kiện để mặc thử.
                            </p>
                            <ImageUpload 
                                text="Tải ảnh trang phục / phụ kiện" 
                                onFileSelect={handleEditorAccessoryFileSelect} 
                                multiple={true} 
                            />
                            <div className="grid grid-cols-3 gap-2 mt-2">
                                {editorAccessoryImages.map((file, index) => (
                                    <ImagePreview 
                                        key={index} 
                                        file={file} 
                                        onRemove={() => removeEditorAccessoryImage(index)} 
                                    />
                                ))}
                            </div>
                        </div>
                        <AspectRatioSelector
                            label="Tỷ lệ khung hình đầu ra"
                            options={["Auto", "1:1", "3:4", "4:3", "9:16", "16:9"]}
                            selected={editorAspectRatio}
                            onSelect={setEditorAspectRatio}
                        />
                    </div>
                </Section>
            </div>
            <footer className="flex-shrink-0 pt-4 border-t border-gray-300 dark:border-gray-700">
                <div className="flex gap-4">
                    <button
                        onClick={onEditImage}
                        disabled={isEditing || !editorImage || (!editorPrompt.trim() && editorAccessoryImages.length === 0) }
                        className="flex items-center justify-center w-full gap-2 px-4 py-3 font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed"
                    >
                        <WandIcon className="w-5 h-5"/>
                        {isEditing ? 'Đang áp dụng...' : 'Áp dụng Chỉnh sửa'}
                    </button>
                    <button onClick={onEditorReset} className="flex items-center justify-center gap-2 px-4 py-3 font-bold bg-gray-200 rounded-lg text-gray-800 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-50 dark:hover:bg-gray-500">
                        <HistoryIcon className="w-5 h-5"/>
                        Làm lại
                    </button>
                </div>
            </footer>
        </>
      )}
    </aside>
  );
}
