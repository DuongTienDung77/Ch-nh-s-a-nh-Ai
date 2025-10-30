
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { generateImage, applyPostProcessing, cropPortrait, analyzeImage, extractItem, describeImageContext, processInpainting, enhanceImage, editImageWithPrompt, applyCameraAngle } from './services/geminiService';
import type { StudioConfig, UploadedFile, Preset, EditorAspectRatio, CameraAngle } from './types';
import { WandIcon, DownloadIcon, UserIcon, MagnifyingGlassIcon, ClipboardIcon, CheckIcon, ScissorsIcon, ExclamationIcon, UploadIcon, PencilIcon, HandIcon, MinusIcon, PlusIcon, ZoomOutIcon, ZoomInIcon, ResetZoomIcon, RocketIcon, PencilSquareIcon, LightbulbIcon } from './components/icons';
import { MAN_ART_CONCEPT, MAN_POSTER_CONCEPT } from './concepts/blackDivinity';
import { MASTER_MECHANISM_CONCEPT } from './concepts/masterMechanism';
import { IMAGE_PROCESSING_CONCEPT } from './concepts/imageProcessing';
import { CAMERA_ANGLES } from './concepts/cameraAngles';

type ActiveTab = 'studio' | 'analyzer' | 'extractor' | 'remover' | 'enhancer' | 'editor';

const initialConfig: StudioConfig = {
    characterDescription: '',
    lockDna: true,
    sketchDescription: '',
    contextDescription: '',
    generalInstructions: 'Nhân vật từ ảnh tham chiếu sẽ mặc trang phục và phụ kiện từ ảnh phác thảo/phong cách. Giữ nguyên hoàn toàn khuôn mặt và nhận dạng của nhân vật.',
    aspectRatio: '9:16',
    outputFormat: 'PNG',
    quality: 'DCI 4K',
    positivePrompt: "Photorealistic studio portrait. Skin shows fine micro-texture and subtle subsurface scattering; eyes tack sharp with crisp lashes; hairline blends cleanly with individual strands and natural flyaways. Fabric shows authentic weave, seams and natural wrinkles; metals reflect with tiny imperfections. Lighting coherent with scene; natural shadow falloff on cheekbone, jawline and nose. Background has believable micro-details; avoid CGI-clean look. 85mm equivalent, f/2.0–f/2.8; subject tack sharp, cinematic color grade; confident posture, slight asymmetry. Upscale portraits or full-body photos to 8K with true-to-life detail like high-end camera RAW. Preserve skin texture, hair, fabric, and natural lighting — no oversharpening, no artificiality. Super-detailed 8K upscaled original images preserve real human skin texture with visible pores, micro-hairs, fine fabric fibers, and natural tones. Maintain realistic lighting, cinematic contrast, and photo-realistic clarity. Emphasize natural micro-details around eyes, lips, and hair without over-sharpening. Render as authentic, film-quality photographic realism. CRUCIAL DNA PRESERVATION: The model's identity, face, and body MUST be perfectly preserved from the original image. Do not change the person. The final image must be of the same person. Maintain all defining characteristics (facial structure, skin tone, hair color and style, unique features)",
    negativePrompt: "plastic skin, waxy, airbrushed, porcelain finish, watercolor skin, low-frequency blur, fake beauty filter, AI artifacts, extra fingers, distorted hands, missing knuckles, wrong anatomy, blurry eyes, halo hair edges, warped text or logos, flat lighting, uniform background blur, banding, blown highlights, over-shar halos, perfect symmetry, CGI-clean background, changing the person, different person, inconsistent identity, changing character DNA, different hairstyle, different eye color, morphed face, blurry, low quality, jpeg artifacts, ugly, duplicate, morbid, mutilated, out of frame, extra fingers, mutated hands, poorly drawn hands, poorly drawn face, mutation, deformed, bad anatomy, bad proportions, extra limbs, cloned face, disfigured, gross proportions, malformed limbs, missing arms, missing legs, extra arms, extra legs, fused fingers, too many fingers, long neck"
};

const ImagePanel: React.FC<{
    title: string;
    imageUrl: string | null;
    isLoading: boolean;
    loadingText: string;
    error?: string | null;
    placeholder: React.ReactNode;
    onDownload?: () => void;
    onCrop?: () => void;
}> = ({ title, imageUrl, isLoading, loadingText, error, placeholder, onDownload, onCrop }) => {
    return (
        <div className="w-full h-full flex flex-col">
            <h3 className="text-lg font-semibold text-center mb-2 text-gray-700 dark:text-gray-300">{title}</h3>
            <div className="flex-1 flex items-center justify-center bg-white dark:bg-gray-900 rounded-xl border border-gray-300 dark:border-gray-700 relative overflow-hidden">
                {isLoading && (
                    <div className="flex flex-col items-center gap-4 text-gray-600 dark:text-gray-400">
                        <WandIcon className="w-12 h-12 animate-pulse text-blue-500" />
                        <span className="text-xl font-semibold">{loadingText}</span>
                        <p className="text-sm">This might take a moment.</p>
                    </div>
                )}
                {error && !isLoading && (
                    <div className="text-center text-red-500 dark:text-red-400 p-4">
                        <h3 className="text-xl font-bold mb-2">An Error Occurred</h3>
                        <p className="text-sm bg-red-100 dark:bg-red-900/50 p-3 rounded-md">{error}</p>
                    </div>
                )}
                {!isLoading && !error && imageUrl && (
                    <>
                        <img src={imageUrl} alt={title} className="object-contain w-full h-full" />
                        <div className="absolute bottom-4 right-4 flex items-center gap-2">
                            {onCrop && (
                                <button
                                    onClick={onCrop}
                                    className="flex items-center gap-2 px-4 py-2 font-semibold text-white bg-green-600 rounded-lg shadow-lg hover:bg-green-700 transition-colors"
                                    aria-label="Crop portrait"
                                >
                                   <UserIcon className="w-5 h-5" /> 
                                   Crop Chân Dung
                                </button>
                            )}
                            {onDownload && (
                                 <button 
                                    onClick={onDownload}
                                    className="flex items-center gap-2 px-4 py-2 font-semibold text-white bg-blue-600 rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
                                    aria-label="Download image"
                                >
                                   <DownloadIcon className="w-5 h-5" />
                                   Tải xuống
                                </button>
                            )}
                        </div>
                    </>
                )}
                {!isLoading && !error && !imageUrl && placeholder}
            </div>
        </div>
    );
};

const MainDisplay: React.FC<{
    imageUrl: string | null;
    isLoading: boolean;
    error: string | null;
    postProcessedImageUrl: string | null;
    isPostProcessing: boolean;
    postProcessingError: string | null;
    isCropping: boolean;
    onCropPortrait: () => void;
    isApplyingAngle: boolean;
}> = ({ imageUrl, isLoading, error, postProcessedImageUrl, isPostProcessing, postProcessingError, isCropping, onCropPortrait, isApplyingAngle }) => {

    const handleDownload = (url: string | null, type: 'original' | 'post-processed') => {
        if (!url) return;
        const link = document.createElement('a');
        link.href = url;
        link.download = `ai-studio-image-${type}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    
    const getLoadingText = () => {
      if (isCropping) return "Đang crop chân dung...";
      if (isApplyingAngle) return "Đang áp dụng góc chụp...";
      if (isPostProcessing) return "Applying concept...";
      return "Applying concept...";
    }

    return (
        <main className="flex-1 flex flex-col p-6 bg-gray-200 dark:bg-gray-800 overflow-y-auto">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
                <ImagePanel 
                    title="Ảnh gốc"
                    imageUrl={imageUrl}
                    isLoading={isLoading}
                    loadingText="AI is creating magic..."
                    error={error}
                    placeholder={
                        <div className="text-center text-gray-500">
                            <h2 className="text-2xl font-bold mb-2">AI Image Studio</h2>
                            <p>Your generated image will appear here.</p>
                        </div>
                    }
                    onDownload={() => handleDownload(imageUrl, 'original')}
                />
                <ImagePanel 
                    title="Ảnh hậu kì"
                    imageUrl={postProcessedImageUrl}
                    isLoading={isPostProcessing || isCropping || isApplyingAngle}
                    loadingText={getLoadingText()}
                    error={postProcessingError}
                    placeholder={
                        <div className="text-center text-gray-500">
                             <h2 className="text-2xl font-bold mb-2">Post-Processed Image</h2>
                            <p>Apply a concept to the original image.</p>
                        </div>
                    }
                    onDownload={() => handleDownload(postProcessedImageUrl, 'post-processed')}
                    onCrop={postProcessedImageUrl ? onCropPortrait : undefined}
                />
            </div>
        </main>
    );
};

const AnalysisDisplay: React.FC<{
    analysisImage: UploadedFile | null;
    analysisResult: string | null;
    isAnalyzing: boolean;
    analysisError: string | null;
}> = ({ analysisImage, analysisResult, isAnalyzing, analysisError }) => {
    const [isCopied, setIsCopied] = useState(false);

    const handleCopy = () => {
        if (!analysisResult) return;
        navigator.clipboard.writeText(analysisResult).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        });
    };

    useEffect(() => {
        setIsCopied(false);
    }, [analysisResult]);

    return (
        <main className="flex-1 flex flex-col lg:flex-row p-6 bg-gray-200 dark:bg-gray-800 overflow-y-auto gap-6">
            <div className="flex-1 flex items-center justify-center bg-white dark:bg-gray-900 rounded-xl border border-gray-300 dark:border-gray-700 min-h-[300px]">
                {analysisImage ? (
                    <img src={analysisImage.dataUrl} alt="Analysis subject" className="object-contain w-full h-full max-h-[85vh] p-2" />
                ) : (
                    <div className="text-center text-gray-500">
                        <h2 className="text-2xl font-bold mb-2">Image Analysis</h2>
                        <p>Upload an image to get started.</p>
                    </div>
                )}
            </div>
            <div className="flex-1 flex flex-col bg-white dark:bg-gray-900 rounded-xl border border-gray-300 dark:border-gray-700">
                <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">Analysis Result</h3>
                    {analysisResult && !isAnalyzing && !analysisError && (
                        <button
                            onClick={handleCopy}
                            className="flex items-center gap-2 px-3 py-1 text-sm font-semibold text-white bg-blue-600 rounded-md shadow-sm hover:bg-blue-700 transition-colors disabled:bg-blue-800"
                            disabled={isCopied}
                        >
                            {isCopied ? <CheckIcon className="w-4 h-4" /> : <ClipboardIcon className="w-4 h-4" />}
                            {isCopied ? 'Đã sao chép!' : 'Sao chép'}
                        </button>
                    )}
                </div>
                <div className="flex-1 p-6 overflow-y-auto">
                    {isAnalyzing && (
                        <div className="flex flex-col items-center gap-4 text-gray-600 dark:text-gray-400">
                            <MagnifyingGlassIcon className="w-12 h-12 animate-pulse text-green-500" />
                            <span className="text-xl font-semibold">Analyzing Image...</span>
                            <p className="text-sm">The AI is looking closely.</p>
                        </div>
                    )}
                    {analysisError && !isAnalyzing && (
                        <div className="text-center text-red-500 dark:text-red-400 p-4">
                            <h3 className="text-xl font-bold mb-2">Analysis Failed</h3>
                            <p className="text-sm bg-red-100 dark:bg-red-900/50 p-3 rounded-md">{analysisError}</p>
                        </div>
                    )}
                    {!isAnalyzing && !analysisError && analysisResult && (
                        <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">{analysisResult}</p>
                    )}
                    {!isAnalyzing && !analysisError && !analysisResult && (
                        <div className="text-center text-gray-500">
                            <p>AI-generated analysis will appear here.</p>
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
};

const ExtractorDisplay: React.FC<{
    originalImage: UploadedFile | null;
    resultUrl: string | null;
    isExtracting: boolean;
    error: string | null;
}> = ({ originalImage, resultUrl, isExtracting, error }) => {

    const handleDownload = (url: string | null) => {
        if (!url) return;
        const link = document.createElement('a');
        link.href = url;
        link.download = `ai-extracted-item-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <main className="flex-1 flex flex-col p-6 bg-gray-200 dark:bg-gray-800 overflow-y-auto">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
                <div className="w-full h-full flex flex-col">
                    <h3 className="text-lg font-semibold text-center mb-2 text-gray-700 dark:text-gray-300">Ảnh gốc</h3>
                    <div className="flex-1 flex items-center justify-center bg-white dark:bg-gray-900 rounded-xl border border-gray-300 dark:border-gray-700 relative overflow-hidden">
                        {originalImage ? (
                            <img src={originalImage.dataUrl} alt="Original for extraction" className="object-contain w-full h-full max-h-[85vh] p-2" />
                        ) : (
                            <div className="text-center text-gray-500">
                                <h2 className="text-2xl font-bold mb-2">Tách Đồ AI</h2>
                                <p>Tải lên ảnh gốc để bắt đầu.</p>
                            </div>
                        )}
                    </div>
                </div>

                <ImagePanel
                    title="Sản phẩm đã tách"
                    imageUrl={resultUrl}
                    isLoading={isExtracting}
                    loadingText="AI đang tách vật phẩm..."
                    error={error}
                    placeholder={
                        <div className="text-center text-gray-500">
                             <h2 className="text-2xl font-bold mb-2">Kết quả</h2>
                            <p>Sản phẩm được tách sẽ xuất hiện ở đây.</p>
                        </div>
                    }
                    onDownload={() => handleDownload(resultUrl)}
                />
            </div>
        </main>
    );
};

// --- START: DrawingCanvas Component ---
const DrawingCanvas: React.FC<{ imageUrl: string; onMaskUpdate: (dataUrl: string | null) => void; }> = ({ imageUrl, onMaskUpdate }) => {
    const visibleCanvasRef = useRef<HTMLCanvasElement>(null);
    const maskCanvasRef = useRef<HTMLCanvasElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    
    const [isDrawing, setIsDrawing] = useState(false);
    const [brushSize, setBrushSize] = useState(25);
    const lastPos = useRef<{x: number, y: number} | null>(null);

    const [scale, setScale] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartPoint, setDragStartPoint] = useState({ x: 0, y: 0 });
    const [interactionMode, setInteractionMode] = useState('draw');
    const [aspectRatio, setAspectRatio] = useState('1 / 1');

    const MIN_BRUSH_SIZE = 2;
    const MAX_BRUSH_SIZE = 100;
    const MIN_SCALE = 0.2;
    const MAX_SCALE = 10;
    const ZOOM_SENSITIVITY = 0.001;
    const BRUSH_CORE_COLOR = '#FFFFFF';
    const BRUSH_GLOW_COLOR = '#00BFFF';
    const BRUSH_GLOW_BLUR = 15;

    const getCoords = useCallback((event: MouseEvent | TouchEvent) => {
      const canvas = visibleCanvasRef.current;
      if (!canvas) return null;

      const rect = canvas.getBoundingClientRect();
      const point = 'touches' in event ? event.touches[0] : event;
      if (!point) return null;

      const clientX = point.clientX;
      const clientY = point.clientY;

      const canvasX = (clientX - rect.left - offset.x) / scale;
      const canvasY = (clientY - rect.top - offset.y) / scale;
      
      return { x: canvasX, y: canvasY };
    }, [scale, offset]);
    
    const draw = useCallback((event: React.MouseEvent | React.TouchEvent) => {
      if (!isDrawing) return;
      event.preventDefault();
      const coords = getCoords(event.nativeEvent);
      if (!coords || !lastPos.current) return;
      
      const visibleCtx = visibleCanvasRef.current?.getContext('2d');
      const maskCtx = maskCanvasRef.current?.getContext('2d');
      if (!visibleCtx || !maskCtx) return;
      
      const setupContext = (ctx: CanvasRenderingContext2D) => {
          ctx.lineWidth = brushSize;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
      }

      const drawLine = (ctx: CanvasRenderingContext2D) => {
        setupContext(ctx);
        ctx.beginPath();
        ctx.moveTo(lastPos.current!.x, lastPos.current!.y);
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
      };
      
      visibleCtx.strokeStyle = BRUSH_CORE_COLOR;
      visibleCtx.shadowColor = BRUSH_GLOW_COLOR;
      visibleCtx.shadowBlur = BRUSH_GLOW_BLUR;
      drawLine(visibleCtx);
      
      maskCtx.strokeStyle = BRUSH_CORE_COLOR;
      maskCtx.shadowColor = 'transparent';
      maskCtx.shadowBlur = 0;
      drawLine(maskCtx);
      
      lastPos.current = coords;
    }, [isDrawing, getCoords, brushSize]);

    const stopDrawing = useCallback(() => {
      if (!isDrawing) return;
      setIsDrawing(false);
      lastPos.current = null;
      
      const dataCanvas = maskCanvasRef.current;
      const ctx = dataCanvas?.getContext('2d', { willReadFrequently: true });
      if (!ctx || !dataCanvas || dataCanvas.width === 0 || dataCanvas.height === 0) return;

      const isCanvasBlank = !ctx.getImageData(0, 0, dataCanvas.width, dataCanvas.height).data.some(channel => channel !== 0);
      if (isCanvasBlank) {
        onMaskUpdate(null);
        return;
      }

      const finalMaskCanvas = document.createElement('canvas');
      finalMaskCanvas.width = dataCanvas.width;
      finalMaskCanvas.height = dataCanvas.height;
      const finalMaskCtx = finalMaskCanvas.getContext('2d');

      if (finalMaskCtx) {
        finalMaskCtx.fillStyle = 'black';
        finalMaskCtx.fillRect(0, 0, finalMaskCanvas.width, finalMaskCanvas.height);
        finalMaskCtx.globalCompositeOperation = 'destination-out';
        finalMaskCtx.drawImage(dataCanvas, 0, 0);
        finalMaskCtx.globalCompositeOperation = 'destination-over';
        finalMaskCtx.fillStyle = 'white';
        finalMaskCtx.fillRect(0, 0, finalMaskCanvas.width, finalMaskCanvas.height);
        
        onMaskUpdate(finalMaskCanvas.toDataURL('image/png'));
      }
    }, [isDrawing, onMaskUpdate]);
    
    const handleInteractionStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        const touch = 'touches' in e.nativeEvent ? e.nativeEvent.touches[0] : null;
        const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
        const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;

        if (interactionMode === 'draw') {
            setIsDrawing(true);
            const coords = getCoords(e.nativeEvent);
            if (coords) lastPos.current = coords;
        } else {
            setIsDragging(true);
            setDragStartPoint({ x: clientX - offset.x, y: clientY - offset.y });
        }
    }, [interactionMode, getCoords, offset.x, offset.y]);

    const handleInteractionMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        const touch = 'touches' in e.nativeEvent ? e.nativeEvent.touches[0] : null;
        const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
        const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;

        if (interactionMode === 'pan' && isDragging) {
            setOffset({ x: clientX - dragStartPoint.x, y: clientY - dragStartPoint.y });
        } else if (interactionMode === 'draw' && isDrawing) {
            draw(e);
        }
    }, [isDragging, isDrawing, interactionMode, dragStartPoint.x, dragStartPoint.y, draw]);
    
    const handleInteractionEnd = useCallback(() => {
        if (interactionMode === 'draw') {
            stopDrawing();
        }
        setIsDrawing(false);
        setIsDragging(false);
    }, [interactionMode, stopDrawing]);
    
    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const scroll = e.deltaY * -ZOOM_SENSITIVITY;
        const newScale = Math.min(Math.max(scale + scroll, MIN_SCALE), MAX_SCALE);
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const newOffsetX = mouseX - (mouseX - offset.x) * (newScale / scale);
        const newOffsetY = mouseY - (mouseY - offset.y) * (newScale / scale);
        setScale(newScale);
        setOffset({ x: newOffsetX, y: newOffsetY });
    };
    
    const handleZoom = (direction: 'in' | 'out') => {
      const zoomFactor = 1.2;
      const newScale = direction === 'in' ? scale * zoomFactor : scale / zoomFactor;
      const clampedScale = Math.min(Math.max(newScale, MIN_SCALE), MAX_SCALE);
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const newOffsetX = centerX - (centerX - offset.x) * (clampedScale / scale);
        const newOffsetY = centerY - (centerY - offset.y) * (clampedScale / scale);
        setScale(clampedScale);
        setOffset({ x: newOffsetX, y: newOffsetY });
      }
    };
    
    const resetTransform = () => {
      setScale(1);
      setOffset({ x: 0, y: 0 });
    };

    const clearCanvas = useCallback(() => {
      const canvases = [visibleCanvasRef.current, maskCanvasRef.current];
      canvases.forEach(canvas => {
        const ctx = canvas?.getContext('2d');
        if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      });
      onMaskUpdate(null);
    }, [onMaskUpdate]);

    useEffect(() => {
      const image = imageRef.current;
      const handleLoad = () => {
          if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
              setAspectRatio(`${image.naturalWidth} / ${image.naturalHeight}`);
              const canvases = [visibleCanvasRef.current, maskCanvasRef.current];
              canvases.forEach(canvas => {
                  if (canvas) {
                      canvas.width = image.naturalWidth;
                      canvas.height = image.naturalHeight;
                  }
              });
              clearCanvas();
          }
      };
      if (image) {
          if (image.complete) handleLoad();
          else image.addEventListener('load', handleLoad);
      }
      return () => image?.removeEventListener('load', handleLoad);
    }, [imageUrl, clearCanvas]);

    const changeBrushSize = (amount: number) => {
      setBrushSize(prev => Math.max(MIN_BRUSH_SIZE, Math.min(MAX_BRUSH_SIZE, prev + amount)));
    };

    return (
      <div 
        ref={containerRef} 
        className="relative w-full flex items-center justify-center touch-none overflow-hidden bg-gray-900/50"
        style={{ aspectRatio }}
        onWheel={handleWheel}
        onMouseDown={handleInteractionStart}
        onMouseMove={handleInteractionMove}
        onMouseUp={handleInteractionEnd}
        onMouseLeave={handleInteractionEnd}
        onTouchStart={handleInteractionStart}
        onTouchMove={handleInteractionMove}
        onTouchEnd={handleInteractionEnd}
      >
        <div 
          className="absolute top-0 left-0"
          style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              cursor: interactionMode === 'pan' ? (isDragging ? 'grabbing' : 'grab') : 'crosshair',
          }}
         >
          <img
            ref={imageRef}
            src={imageUrl}
            alt="Draw mask here"
            className="w-full h-full object-contain pointer-events-none"
            crossOrigin="anonymous"
            draggable="false"
          />
          <canvas ref={maskCanvasRef} className="absolute top-0 left-0 w-full h-full pointer-events-none" style={{ display: 'none' }} />
          <canvas ref={visibleCanvasRef} className="absolute top-0 left-0 w-full h-full" />
        </div>
        <div className="absolute bottom-2 right-2 z-10">
          <button onClick={clearCanvas} className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg shadow-md hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500">
            Clear Drawing
          </button>
        </div>
        <div className="absolute bottom-2 left-2 z-10 flex items-center gap-1 bg-gray-900/70 backdrop-blur-sm p-1.5 rounded-lg border border-gray-700">
          <button onClick={() => setInteractionMode('draw')} className={`p-2 rounded-md text-gray-200 transition-colors ${interactionMode === 'draw' ? 'bg-blue-500' : 'hover:bg-gray-700'}`} aria-label="Draw Mode"><PencilIcon className="w-5 h-5" /></button>
          <button onClick={() => setInteractionMode('pan')} className={`p-2 rounded-md text-gray-200 transition-colors ${interactionMode === 'pan' ? 'bg-blue-500' : 'hover:bg-gray-700'}`} aria-label="Pan Mode"><HandIcon className="w-5 h-5" /></button>
          <div className="w-px h-6 bg-gray-600 mx-1"></div>
          <button onClick={() => changeBrushSize(-5)} disabled={brushSize <= MIN_BRUSH_SIZE} className="p-1 rounded-md text-gray-200 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><MinusIcon className="w-5 h-5" /></button>
          <span className="text-sm font-semibold text-white w-8 text-center" title="Brush Size">{brushSize}</span>
          <button onClick={() => changeBrushSize(5)} disabled={brushSize >= MAX_BRUSH_SIZE} className="p-1 rounded-md text-gray-200 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><PlusIcon className="w-5 h-5" /></button>
           <div className="w-px h-6 bg-gray-600 mx-1"></div>
           <button onClick={() => handleZoom('out')} disabled={scale <= MIN_SCALE} className="p-2 rounded-md text-gray-200 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" aria-label="Zoom Out"><ZoomOutIcon className="w-5 h-5" /></button>
          <button onClick={() => handleZoom('in')} disabled={scale >= MAX_SCALE} className="p-2 rounded-md text-gray-200 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" aria-label="Zoom In"><ZoomInIcon className="w-5 h-5" /></button>
          <button onClick={resetTransform} className="p-2 rounded-md text-gray-200 hover:bg-gray-700 transition-colors" aria-label="Reset View"><ResetZoomIcon className="w-5 h-5" /></button>
        </div>
      </div>
    );
};
// --- END: DrawingCanvas Component ---


// --- START: RemoverDisplay Component ---
const RemoverDisplay: React.FC<{
    image: UploadedFile | null;
    processedImage: string | null;
    isLoading: boolean;
    loadingMessage: string;
    error: string | null;
    objectRemovalMode: 'mask' | 'prompt';
    setMaskImage: (dataUrl: string | null) => void;
}> = ({ image, processedImage, isLoading, loadingMessage, error, objectRemovalMode, setMaskImage }) => {
    
    const handleDownload = () => {
        if (processedImage) {
            const link = document.createElement('a');
            link.href = processedImage;
            link.download = 'ai-removed-object.png';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const renderResultContent = () => {
        if (isLoading) {
          return <div className="flex flex-col items-center justify-center h-full"><WandIcon className="w-12 h-12 animate-pulse text-red-500" /><p className="mt-4 text-gray-300 text-center">{loadingMessage || 'AI is working its magic...'}</p></div>;
        }
        if (error) {
          return (
            <div className="flex flex-col items-center justify-center h-full text-center text-red-400 bg-red-900/20 p-4 rounded-lg">
              <ExclamationIcon className="h-12 w-12 mb-4" />
              <p className="font-semibold">An Error Occurred</p>
              <p className="text-sm">{error}</p>
            </div>
          );
        }
        if (processedImage) {
          return (
            <>
                <img src={processedImage} alt="Processed Result" className="object-contain w-full h-full" />
                <div className="absolute bottom-4 right-4">
                    <button
                        onClick={handleDownload}
                        className="flex items-center gap-2 px-4 py-2 font-semibold text-white bg-blue-600 rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
                    >
                        <DownloadIcon className="w-5 h-5"/>
                        Tải xuống
                    </button>
                </div>
            </>
          );
        }
        return (
          <div className="flex items-center justify-center h-full text-gray-500">
            <p>Your processed image will appear here.</p>
          </div>
        );
      };

    return (
        <main className="flex-1 flex flex-col p-6 bg-gray-200 dark:bg-gray-800 overflow-y-auto">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
                 <div className="w-full h-full flex flex-col">
                    <h3 className="text-lg font-semibold text-center mb-2 text-gray-700 dark:text-gray-300">Ảnh gốc & Vùng chọn</h3>
                    <div className="flex-1 flex items-center justify-center bg-white dark:bg-gray-900 rounded-xl border border-gray-300 dark:border-gray-700 relative overflow-hidden">
                       {image ? (
                           objectRemovalMode === 'mask' ? (
                               <DrawingCanvas imageUrl={image.dataUrl} onMaskUpdate={setMaskImage} />
                           ) : (
                               <img src={image.dataUrl} alt="Original for removal" className="object-contain w-full h-full p-2" />
                           )
                       ) : (
                            <div className="text-center text-gray-500">
                                <h2 className="text-2xl font-bold mb-2">Xóa Đối Tượng</h2>
                                <p>Tải lên một ảnh để bắt đầu.</p>
                            </div>
                       )}
                    </div>
                </div>
                <div className="w-full h-full flex flex-col">
                    <h3 className="text-lg font-semibold text-center mb-2 text-gray-700 dark:text-gray-300">Kết quả</h3>
                    <div className="flex-1 flex items-center justify-center bg-white dark:bg-gray-900 rounded-xl border border-gray-300 dark:border-gray-700 relative overflow-hidden">
                        {renderResultContent()}
                    </div>
                </div>
            </div>
        </main>
    );
};
// --- END: RemoverDisplay Component ---

const ZoomableImage: React.FC<{
    imageUrl: string | null;
    transform: { scale: number; offset: { x: number; y: number } };
    onTransformChange: (transform: { scale: number; offset: { x: number; y: number } }) => void;
    placeholder: React.ReactNode;
}> = ({ imageUrl, transform, onTransformChange, placeholder }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartPoint, setDragStartPoint] = useState({ x: 0, y: 0 });

    const MIN_SCALE = 0.5;
    const MAX_SCALE = 10;
    const ZOOM_SENSITIVITY = 0.001;

    const handleInteractionStart = (e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault();
        const point = 'touches' in e.nativeEvent ? e.nativeEvent.touches[0] : (e as React.MouseEvent);
        setIsDragging(true);
        setDragStartPoint({ x: point.clientX - transform.offset.x, y: point.clientY - transform.offset.y });
    };

    const handleInteractionMove = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDragging) return;
        e.preventDefault();
        const point = 'touches' in e.nativeEvent ? e.nativeEvent.touches[0] : (e as React.MouseEvent);
        onTransformChange({
            ...transform,
            offset: { x: point.clientX - dragStartPoint.x, y: point.clientY - dragStartPoint.y }
        });
    };

    const handleInteractionEnd = () => {
        setIsDragging(false);
    };

    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const scroll = e.deltaY * -ZOOM_SENSITIVITY;
        const newScale = Math.min(Math.max(transform.scale + scroll, MIN_SCALE), MAX_SCALE);
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const newOffsetX = mouseX - (mouseX - transform.offset.x) * (newScale / transform.scale);
        const newOffsetY = mouseY - (mouseY - transform.offset.y) * (newScale / transform.scale);
        onTransformChange({ scale: newScale, offset: { x: newOffsetX, y: newOffsetY } });
    };
    
    return (
        <div 
            ref={containerRef}
            className="w-full h-full flex items-center justify-center bg-white dark:bg-gray-900 rounded-xl border border-gray-300 dark:border-gray-700 relative overflow-hidden"
            onMouseDown={handleInteractionStart}
            onMouseMove={handleInteractionMove}
            onMouseUp={handleInteractionEnd}
            onMouseLeave={handleInteractionEnd}
            onTouchStart={handleInteractionStart}
            onTouchMove={handleInteractionMove}
            onTouchEnd={handleInteractionEnd}
            onWheel={handleWheel}
            style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
        >
            {imageUrl ? (
                <img 
                    src={imageUrl} 
                    alt="Zoomable content" 
                    className="object-contain pointer-events-none"
                    style={{ 
                        width: '100%', 
                        height: '100%',
                        transform: `translate(${transform.offset.x}px, ${transform.offset.y}px) scale(${transform.scale})`,
                        transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                    }}
                    draggable="false"
                />
            ) : placeholder}
        </div>
    );
};


const EnhancerDisplay: React.FC<{
    originalImage: UploadedFile | null;
    resultUrl: string | null;
    isEnhancing: boolean;
    error: string | null;
}> = ({ originalImage, resultUrl, isEnhancing, error }) => {
    const [transform, setTransform] = useState({ scale: 1, offset: { x: 0, y: 0 } });
    const MIN_SCALE = 0.5;
    const MAX_SCALE = 10;

    const handleDownload = (url: string | null, name: string) => {
        if (!url) return;
        const link = document.createElement('a');
        link.href = url;
        link.download = `${name}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleZoom = (direction: 'in' | 'out') => {
        const zoomFactor = 1.3;
        const newScale = direction === 'in' ? transform.scale * zoomFactor : transform.scale / zoomFactor;
        const clampedScale = Math.min(Math.max(newScale, MIN_SCALE), MAX_SCALE);
        
        // This simple zoom focuses on the center. More complex logic is needed for mouse-pointer-centric zoom.
        setTransform(prev => ({ ...prev, scale: clampedScale }));
    };

    const resetTransform = () => {
        setTransform({ scale: 1, offset: { x: 0, y: 0 } });
    };

    return (
        <main className="flex-1 flex flex-col p-6 bg-gray-200 dark:bg-gray-800 overflow-y-auto relative">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
                <div className="w-full h-full flex flex-col">
                    <h3 className="text-lg font-semibold text-center mb-2 text-gray-700 dark:text-gray-300">Ảnh gốc</h3>
                    <ZoomableImage
                        imageUrl={originalImage?.dataUrl || null}
                        transform={transform}
                        onTransformChange={setTransform}
                        placeholder={
                             <div className="text-center text-gray-500">
                                <h2 className="text-2xl font-bold mb-2">Nâng Cấp Ảnh</h2>
                                <p>Tải lên ảnh gốc để bắt đầu.</p>
                            </div>
                        }
                    />
                </div>

                <div className="w-full h-full flex flex-col">
                    <h3 className="text-lg font-semibold text-center mb-2 text-gray-700 dark:text-gray-300">Ảnh đã nâng cấp</h3>
                    <div className="flex-1 flex items-center justify-center bg-white dark:bg-gray-900 rounded-xl border border-gray-300 dark:border-gray-700 relative overflow-hidden">
                        {isEnhancing && (
                            <div className="flex flex-col items-center gap-4 text-gray-600 dark:text-gray-400">
                                <RocketIcon className="w-12 h-12 animate-pulse text-emerald-500" />
                                <span className="text-xl font-semibold">AI đang nâng cấp ảnh...</span>
                            </div>
                        )}
                        {error && !isEnhancing && (
                            <div className="text-center text-red-500 dark:text-red-400 p-4">
                                <h3 className="text-xl font-bold mb-2">An Error Occurred</h3>
                                <p className="text-sm bg-red-100 dark:bg-red-900/50 p-3 rounded-md">{error}</p>
                            </div>
                        )}
                         {!isEnhancing && !error && (
                            <ZoomableImage
                                imageUrl={resultUrl}
                                transform={transform}
                                onTransformChange={setTransform}
                                placeholder={
                                    <div className="text-center text-gray-500">
                                        <h2 className="text-2xl font-bold mb-2">Kết quả</h2>
                                        <p>Ảnh đã nâng cấp sẽ xuất hiện ở đây.</p>
                                    </div>
                                }
                            />
                        )}
                         {!isEnhancing && !error && resultUrl && (
                             <div className="absolute bottom-4 right-4 z-20">
                                 <button
                                     onClick={() => handleDownload(resultUrl, 'ai-enhanced-image')}
                                     className="flex items-center gap-2 px-4 py-2 font-semibold text-white bg-blue-600 rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
                                 >
                                     <DownloadIcon className="w-5 h-5"/>
                                     Tải xuống
                                 </button>
                             </div>
                         )}
                    </div>
                </div>
            </div>
            
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-gray-900/70 backdrop-blur-sm p-1.5 rounded-lg border border-gray-700">
                <button onClick={() => handleZoom('out')} disabled={transform.scale <= MIN_SCALE} className="p-2 rounded-md text-gray-200 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" aria-label="Zoom Out"><ZoomOutIcon className="w-5 h-5" /></button>
                <button onClick={() => handleZoom('in')} disabled={transform.scale >= MAX_SCALE} className="p-2 rounded-md text-gray-200 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" aria-label="Zoom In"><ZoomInIcon className="w-5 h-5" /></button>
                <button onClick={resetTransform} className="p-2 rounded-md text-gray-200 hover:bg-gray-700 transition-colors" aria-label="Reset View"><ResetZoomIcon className="w-5 h-5" /></button>
            </div>
        </main>
    );
};

const EditorDisplay: React.FC<{
    originalImage: UploadedFile | null;
    resultUrl: string | null;
    isEditing: boolean;
    error: string | null;
}> = ({ originalImage, resultUrl, isEditing, error }) => {

    const handleDownload = (url: string | null) => {
        if (!url) return;
        const link = document.createElement('a');
        link.href = url;
        link.download = `ai-edited-image-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <main className="flex-1 flex flex-col p-6 bg-gray-200 dark:bg-gray-800 overflow-y-auto">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
                <ImagePanel
                    title="Original Image"
                    imageUrl={originalImage?.dataUrl || null}
                    isLoading={false}
                    loadingText=""
                    error={null}
                    placeholder={
                        <div className="text-center text-gray-500">
                            <h2 className="text-2xl font-bold mb-2">AI Image Editor</h2>
                            <p>Upload an image to start editing.</p>
                        </div>
                    }
                />
                <ImagePanel
                    title="Edited Result"
                    imageUrl={resultUrl}
                    isLoading={isEditing}
                    loadingText="AI is applying your edit..."
                    error={error}
                    placeholder={
                        <div className="text-center text-gray-500">
                             <h2 className="text-2xl font-bold mb-2">Result</h2>
                            <p>Your edited image will appear here.</p>
                        </div>
                    }
                    onDownload={() => handleDownload(resultUrl)}
                />
            </div>
        </main>
    );
};

export default function App() {
  const [config, setConfig] = useState<StudioConfig>(initialConfig);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');

  // Studio State
  const [characterImages, setCharacterImages] = useState<UploadedFile[]>([]);
  const [sketchImages, setSketchImages] = useState<UploadedFile[]>([]);
  const [contextImage, setContextImage] = useState<UploadedFile | null>(null);
  const [postProcessedImageUrl, setPostProcessedImageUrl] = useState<string | null>(null);
  const [isPostProcessing, setIsPostProcessing] = useState<boolean>(false);
  const [postProcessingError, setPostProcessingError] = useState<string | null>(null);
  const [isCropping, setIsCropping] = useState<boolean>(false);
  const [isApplyingAngle, setIsApplyingAngle] = useState<boolean>(false);
  const [activePresetName, setActivePresetName] = useState<string | null>(null);
  const [activeAngleName, setActiveAngleName] = useState<string | null>(null);
  
  // Analysis State
  const [analysisImage, setAnalysisImage] = useState<UploadedFile | null>(null);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Extractor State
  const [extractorImage, setExtractorImage] = useState<UploadedFile | null>(null);
  const [extractorResultUrl, setExtractorResultUrl] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [extractorError, setExtractorError] = useState<string | null>(null);
  const [extractorDescription, setExtractorDescription] = useState<string>('');
  const [extractorStyle, setExtractorStyle] = useState<'Trải phẳng' | 'Treo trên móc' | 'Manocanh Vô hình'>('Trải phẳng');

  // Remover State
  const [removerImage, setRemoverImage] = useState<UploadedFile | null>(null);
  const [removerProcessedImage, setRemoverProcessedImage] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);
  const [removerLoadingMessage, setRemoverLoadingMessage] = useState('');
  const [removerError, setRemoverError] = useState<string | null>(null);
  const [removerEditMode, setRemoverEditMode] = useState<'watermark' | 'object'>('object');
  const [removerMaskImage, setRemoverMaskImage] = useState<string | null>(null);
  const [removerObjectRemovalMode, setRemoverObjectRemovalMode] = useState<'mask' | 'prompt'>('mask');
  const [removerObjectPrompt, setRemoverObjectPrompt] = useState<string>('');

  // Enhancer State
  const [enhancerImage, setEnhancerImage] = useState<UploadedFile | null>(null);
  const [enhancerResultUrl, setEnhancerResultUrl] = useState<string | null>(null);
  const [isEnhancing, setIsEnhancing] = useState<boolean>(false);
  const [enhancerError, setEnhancerError] = useState<string | null>(null);
  const [enhancerTask, setEnhancerTask] = useState<'enhance' | 'color' | 'studio' | 'natural' | 'skin'>('enhance');
  const [enhancerQuality, setEnhancerQuality] = useState<'2K' | '4K' | '8K' | '10K'>('8K');
  const [enhancerStyle, setEnhancerStyle] = useState<'natural' | 'cinematic' | 'studio' | 'soft' | 'landscape'>('natural');
  const [enhancerPrompt, setEnhancerPrompt] = useState<string>('');

  // Editor State
  const [editorImage, setEditorImage] = useState<UploadedFile | null>(null);
  const [editorPrompt, setEditorPrompt] = useState<string>('');
  const [editorAccessoryImages, setEditorAccessoryImages] = useState<UploadedFile[]>([]);
  const [editorResultUrl, setEditorResultUrl] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [editorAspectRatio, setEditorAspectRatio] = useState<EditorAspectRatio>('Auto');


  const concepts = [IMAGE_PROCESSING_CONCEPT, MASTER_MECHANISM_CONCEPT, MAN_ART_CONCEPT, MAN_POSTER_CONCEPT];

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const fileToUploadedFile = (file: File): Promise<UploadedFile> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target && typeof event.target.result === 'string') {
                resolve({
                    name: file.name,
                    dataUrl: event.target.result,
                    mimeType: file.type,
                });
            } else {
                reject(new Error('Failed to read file.'));
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = async (files: FileList | null, type: 'character' | 'sketch' | 'context') => {
    if (!files) return;

    const uploadedFiles = await Promise.all(Array.from(files).map(fileToUploadedFile));
    
    switch (type) {
        case 'character':
            setCharacterImages(prev => [...prev, ...uploadedFiles]);
            break;
        case 'sketch':
            setSketchImages(prev => [...prev, ...uploadedFiles]);
            break;
        case 'context':
            setContextImage(uploadedFiles[0] || null);
            break;
    }
  };

  const removeImage = (index: number, type: 'character' | 'sketch' | 'context') => {
    switch (type) {
        case 'character':
            setCharacterImages(prev => prev.filter((_, i) => i !== index));
            break;
        case 'sketch':
            setSketchImages(prev => prev.filter((_, i) => i !== index));
            break;
        case 'context':
            setContextImage(null);
            break;
    }
  };

  const handleReset = () => {
    setConfig(initialConfig);
    setImageUrl(null);
    setError(null);
    setCharacterImages([]);
    setSketchImages([]);
    setContextImage(null);
    setPostProcessedImageUrl(null);
    setPostProcessingError(null);
    setActivePresetName(null);
    setActiveAngleName(null);
    handleExtractorReset();
    handleAnalysisReset();
    handleRemoverReset();
    handleEnhancerReset();
    handleEditorReset();
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    setError(null);
    setImageUrl(null);
    setPostProcessedImageUrl(null);
    setPostProcessingError(null);

    try {
      if (
        characterImages.length > 0 &&
        sketchImages.length === 0 &&
        !contextImage &&
        config.sketchDescription.trim() === '' &&
        config.contextDescription.trim() === ''
      ) {
        setImageUrl(characterImages[0].dataUrl);
      } else {
        const resultUrl = await generateImage(config, {
          characterImages,
          sketchImages,
          contextImage
        });
        setImageUrl(resultUrl);
      }
    } catch (e: any) {
      setError(e.message || 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyPreset = async (preset: Preset) => {
    if (!imageUrl) return;
    
    setIsPostProcessing(true);
    setPostProcessingError(null);
    setPostProcessedImageUrl(null);
    setActivePresetName(preset.name);

    try {
      const resultUrl = await applyPostProcessing(imageUrl, preset, config);
      setPostProcessedImageUrl(resultUrl);
    } catch (e: any) {
      setPostProcessingError(e.message || 'An unknown error occurred.');
    } finally {
      setIsPostProcessing(false);
      setActivePresetName(null);
    }
  };

  const handleCropPortrait = async () => {
    if (!postProcessedImageUrl) return;

    setIsCropping(true);
    setPostProcessingError(null);

    try {
      const resultUrl = await cropPortrait(postProcessedImageUrl);
      setPostProcessedImageUrl(resultUrl);
    } catch (e: any) {
      setPostProcessingError(e.message || 'An unknown error occurred while cropping.');
    } finally {
      setIsCropping(false);
    }
  };

  const handleApplyAngle = async (angle: CameraAngle) => {
    const sourceImage = postProcessedImageUrl || imageUrl;
    if (!sourceImage) return;

    setIsApplyingAngle(true);
    setPostProcessingError(null);
    setActiveAngleName(angle.name);

    try {
      const resultUrl = await applyCameraAngle(sourceImage, angle.prompt);
      setPostProcessedImageUrl(resultUrl);
    } catch (e: any) {
      setPostProcessingError(e.message || 'An unknown error occurred.');
    } finally {
      setIsApplyingAngle(false);
      setActiveAngleName(null);
    }
  };

  // --- Analysis Handlers ---
  const handleAnalysisFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const uploadedFile = await fileToUploadedFile(files[0]);
    setAnalysisImage(uploadedFile);
    setAnalysisResult(null);
    setAnalysisError(null);
  };

  const removeAnalysisImage = () => {
    setAnalysisImage(null);
  };

  const handleAnalysisReset = () => {
    setAnalysisImage(null);
    setAnalysisResult(null);
    setAnalysisError(null);
    setIsAnalyzing(false);
  };

  const handleAnalyzeImage = async () => {
    if (!analysisImage) return;

    setIsAnalyzing(true);
    setAnalysisResult(null);
    setAnalysisError(null);
    try {
        const resultText = await analyzeImage(analysisImage);
        setAnalysisResult(resultText);
    } catch (e: any) {
        setAnalysisError(e.message || 'An unknown error occurred during analysis.');
    } finally {
        setIsAnalyzing(false);
    }
  };

  // --- Extractor Handlers ---
  const handleExtractorFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const uploadedFile = await fileToUploadedFile(files[0]);
    setExtractorImage(uploadedFile);
    setExtractorResultUrl(null);
    setExtractorError(null);
  };
  
  const removeExtractorImage = () => {
    setExtractorImage(null);
  };

  const handleExtractorReset = () => {
    setExtractorImage(null);
    setExtractorResultUrl(null);
    setExtractorError(null);
    setIsExtracting(false);
    setExtractorDescription('');
    setExtractorStyle('Trải phẳng');
  };

  const handleExtract = async () => {
      if (!extractorImage) return;

      setIsExtracting(true);
      setExtractorResultUrl(null);
      setExtractorError(null);
      try {
          const resultUrl = await extractItem(extractorImage, extractorDescription, extractorStyle);
          setExtractorResultUrl(resultUrl);
      } catch (e: any) {
          setExtractorError(e.message || 'An unknown error occurred during extraction.');
      } finally {
          setIsExtracting(false);
      }
  };
  
    // --- Remover Handlers ---
    const handleRemoverFileSelect = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        const uploadedFile = await fileToUploadedFile(files[0]);
        setRemoverImage(uploadedFile);
        setRemoverProcessedImage(null);
        setRemoverError(null);
        setRemoverMaskImage(null);
        setRemoverObjectPrompt('');
    };

    const removeRemoverImage = () => setRemoverImage(null);

    const handleRemoverReset = () => {
        setRemoverImage(null);
        setRemoverProcessedImage(null);
        setIsRemoving(false);
        setRemoverLoadingMessage('');
        setRemoverError(null);
        setRemoverEditMode('object');
        setRemoverMaskImage(null);
        setRemoverObjectRemovalMode('mask');
        setRemoverObjectPrompt('');
    };

    const handleProcessRemoverImage = async () => {
        if (!removerImage) {
            setRemoverError("Vui lòng tải ảnh lên trước.");
            return;
        }

        setIsRemoving(true);
        setRemoverError(null);
        setRemoverProcessedImage(null);

        try {
            let finalPrompt: string;

            if (removerEditMode === 'watermark') {
                setRemoverLoadingMessage("Đang xóa watermark...");
                finalPrompt = `Remove all text, watermarks, and logos from the image seamlessly. Reconstruct the cleared areas by inpainting with perfect visual consistency, meticulously matching the original lighting, color grading, texture, and grain. The final image must look untouched, with photorealistic details and no visible editing marks, blur, or artifacts. The output must only be the edited image.`;
                
                const processedUrl = await processInpainting(removerImage, finalPrompt, null);
                setRemoverProcessedImage(processedUrl);

            } else { // object mode
                let removalTarget: string;
                if (removerObjectRemovalMode === 'mask') {
                    if (!removerMaskImage) throw new Error("Vui lòng vẽ một mặt nạ lên đối tượng bạn muốn xóa.");
                    removalTarget = "the masked object";
                } else {
                    if (!removerObjectPrompt.trim()) throw new Error("Vui lòng mô tả đối tượng bạn muốn xóa.");
                    removalTarget = removerObjectPrompt.trim();
                }

                setRemoverLoadingMessage("Bước 1/2: Phân tích ảnh...");
                const imageContext = await describeImageContext(removerImage);

                setRemoverLoadingMessage("Bước 2/2: Đang xóa đối tượng...");
                finalPrompt = `Remove ${removalTarget} from the image seamlessly. Reconstruct the missing area with perfect visual consistency, matching the original lighting, color grading, texture, and depth of field. The background context is: ${imageContext}. Maintain the original composition, photorealistic details, and ensure there are no visible editing marks or blur transitions. The final image must look untouched and of high-end quality, as if the removed subject never existed. The output must only be the edited image.`;

                const processedUrl = await processInpainting(removerImage, finalPrompt, removerMaskImage);
                setRemoverProcessedImage(processedUrl);
            }
        } catch (err: any) {
            console.error(err);
            setRemoverError(err instanceof Error ? err.message : "An unknown error occurred.");
        } finally {
            setIsRemoving(false);
            setRemoverLoadingMessage('');
        }
    };

    // --- Enhancer Handlers ---
    const handleEnhancerFileSelect = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        const uploadedFile = await fileToUploadedFile(files[0]);
        setEnhancerImage(uploadedFile);
        setEnhancerResultUrl(null);
        setEnhancerError(null);
        setEnhancerPrompt('');
    };

    const handleEnhancerReset = () => {
        setEnhancerImage(null);
        setEnhancerResultUrl(null);
        setIsEnhancing(false);
        setEnhancerError(null);
        setEnhancerTask('enhance');
        setEnhancerQuality('8K');
        setEnhancerStyle('natural');
        setEnhancerPrompt('');
    };

    const handleGenerateEnhancerPrompt = () => {
        const P = {
            task: {
                enhance: "Enhance photo clarity and restore micro-details from the original image.",
                color: "Balance exposure, recover shadows/highlights, restore natural HDR tonality.",
                studio: "Transform to professional studio lighting with neutral color and crisp texture.",
                natural: "Subtle sharpening while preserving authentic color and natural noise.",
                skin: "Rebuild realistic skin texture (pores, fine hair) with even tone and no plastic look."
            },
            style: {
                natural: "Preserve daylight color; no teal/orange; neutral white balance.",
                cinematic: "Cinematic HDR grading, gentle contrast, soft bloom highlights.",
                studio: "Neutral key light + soft rim light; clean background feel.",
                soft: "Pastel palette, low contrast, creamy bokeh.",
                landscape: "Deep local contrast and depth cues for outdoor scenes."
            }
        };

        const finalPrompt = [
            `Instruction: Enhance the provided reference image. Do not change identity, pose, scene layout, or composition.`,
            `Task: ${P.task[enhancerTask]}`,
            `Style: ${P.style[enhancerStyle]}`,
            `Quality: ${enhancerQuality} target. Reconstruct fine optical detail; preserve natural skin tone; avoid oversharpen, halos, watercolor smearing, cartoon look.`,
            `Rule: The output MUST be the same photo, only higher fidelity (super-resolution + detail reconstruction).`,
            `Negative Prompt (Strictly Avoid): blurry, plastic skin, cartoonish, oversharpen, halo artifacts, waxy skin, color shift, extra fingers, distortion, JPEG blocks, changing the person, different person, inconsistent identity, changing character DNA, different hairstyle, different eye color, morphed face.`
        ].join("\n");

        setEnhancerPrompt(finalPrompt);
    };

    const handleEnhance = async () => {
        if (!enhancerImage) {
            setEnhancerError("Vui lòng tải ảnh gốc.");
            return;
        }
        if (!enhancerPrompt) {
            setEnhancerError("Hãy bấm 'Sinh Lệnh Xử Lý' trước.");
            return;
        }

        setIsEnhancing(true);
        setEnhancerResultUrl(null);
        setEnhancerError(null);
        try {
            const resultUrl = await enhanceImage(enhancerImage, enhancerPrompt);
            setEnhancerResultUrl(resultUrl);
        } catch (e: any) {
            setEnhancerError(e.message || 'An unknown error occurred during enhancement.');
        } finally {
            setIsEnhancing(false);
        }
    };

    // --- Editor Handlers ---
    const handleEditorFileSelect = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        const uploadedFile = await fileToUploadedFile(files[0]);
        setEditorImage(uploadedFile);
        setEditorResultUrl(null);
        setEditorError(null);
    };

    const handleEditorAccessoryFileSelect = async (files: FileList | null) => {
        if (!files) return;
        const uploadedFiles = await Promise.all(Array.from(files).map(fileToUploadedFile));
        setEditorAccessoryImages(prev => [...prev, ...uploadedFiles]);
    };

    const removeEditorImage = () => {
        setEditorImage(null);
    };
    
    const removeEditorAccessoryImage = (index: number) => {
        setEditorAccessoryImages(prev => prev.filter((_, i) => i !== index));
    };

    const handleEditorReset = () => {
        setEditorImage(null);
        setEditorPrompt('');
        setEditorAccessoryImages([]);
        setEditorResultUrl(null);
        setIsEditing(false);
        setEditorError(null);
        setEditorAspectRatio('Auto');
    };

    const handleEditImage = async () => {
        if (!editorImage) {
            setEditorError('Please upload an image first.');
            return;
        }
        if (!editorPrompt.trim() && editorAccessoryImages.length === 0) {
            setEditorError('Please enter an editing instruction or provide an accessory image.');
            return;
        }

        setIsEditing(true);
        setEditorResultUrl(null);
        setEditorError(null);

        try {
            const resultUrl = await editImageWithPrompt(editorImage, editorPrompt, editorAccessoryImages, editorAspectRatio);
            setEditorResultUrl(resultUrl);
        } catch (e: any) {
            setEditorError(e.message || 'An unknown error occurred during editing.');
        } finally {
            setIsEditing(false);
        }
    };


  const isPostProcessingDisabled = !imageUrl || isLoading || isPostProcessing || isCropping || isApplyingAngle;

  const renderActiveTab = () => {
    switch(activeTab) {
        case 'studio':
            return <MainDisplay 
                imageUrl={imageUrl}
                isLoading={isLoading}
                error={error}
                postProcessedImageUrl={postProcessedImageUrl}
                isPostProcessing={isPostProcessing}
                postProcessingError={postProcessingError}
                isCropping={isCropping}
                onCropPortrait={handleCropPortrait}
                isApplyingAngle={isApplyingAngle}
            />;
        case 'analyzer':
            return <AnalysisDisplay
                analysisImage={analysisImage}
                analysisResult={analysisResult}
                isAnalyzing={isAnalyzing}
                analysisError={analysisError}
            />;
        case 'extractor':
            return <ExtractorDisplay
                originalImage={extractorImage}
                resultUrl={extractorResultUrl}
                isExtracting={isExtracting}
                error={extractorError}
            />;
        case 'remover':
            return <RemoverDisplay
                image={removerImage}
                processedImage={removerProcessedImage}
                isLoading={isRemoving}
                loadingMessage={removerLoadingMessage}
                error={removerError}
                objectRemovalMode={removerObjectRemovalMode}
                setMaskImage={setRemoverMaskImage}
            />;
        case 'enhancer':
            return <EnhancerDisplay
                originalImage={enhancerImage}
                resultUrl={enhancerResultUrl}
                isEnhancing={isEnhancing}
                error={enhancerError}
            />;
        case 'editor':
            return <EditorDisplay
                originalImage={editorImage}
                resultUrl={editorResultUrl}
                isEditing={isEditing}
                error={editorError}
            />;
        default:
            return null;
    }
  }

  return (
    <div className="flex flex-col md:flex-row w-full md:h-screen font-sans bg-white dark:bg-gray-900 text-black dark:text-white">
      <Sidebar 
        config={config} 
        setConfig={setConfig}
        onGenerate={handleGenerate}
        isLoading={isLoading}
        theme={theme}
        setTheme={setTheme}
        characterImages={characterImages}
        sketchImages={sketchImages}
        contextImage={contextImage}
        handleFileSelect={handleFileSelect}
        removeImage={removeImage}
        onReset={handleReset}
        concepts={concepts}
        onApplyPreset={handleApplyPreset}
        isPostProcessingDisabled={isPostProcessingDisabled}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        analysisImage={analysisImage}
        handleAnalysisFileSelect={handleAnalysisFileSelect}
        removeAnalysisImage={removeAnalysisImage}
        onAnalyze={handleAnalyzeImage}
        isAnalyzing={isAnalyzing}
        onAnalysisReset={handleAnalysisReset}
        // Extractor Props
        extractorImage={extractorImage}
        handleExtractorFileSelect={handleExtractorFileSelect}
        removeExtractorImage={removeExtractorImage}
        onExtract={handleExtract}
        isExtracting={isExtracting}
        onExtractorReset={handleExtractorReset}
        extractorDescription={extractorDescription}
        setExtractorDescription={setExtractorDescription}
        extractorStyle={extractorStyle}
        setExtractorStyle={setExtractorStyle}
        // Remover Props
        removerImage={removerImage}
        handleRemoverFileSelect={handleRemoverFileSelect}
        removeRemoverImage={removeRemoverImage}
        onProcessRemover={handleProcessRemoverImage}
        isRemoving={isRemoving}
        onRemoverReset={handleRemoverReset}
        removerEditMode={removerEditMode}
        setRemoverEditMode={setRemoverEditMode}
        removerObjectRemovalMode={removerObjectRemovalMode}
        setRemoverObjectRemovalMode={setRemoverObjectRemovalMode}
        removerObjectPrompt={removerObjectPrompt}
        setRemoverObjectPrompt={setRemoverObjectPrompt}
        // Enhancer Props
        enhancerImage={enhancerImage}
        handleEnhancerFileSelect={handleEnhancerFileSelect}
        onEnhancerReset={handleEnhancerReset}
        onEnhance={handleEnhance}
        isEnhancing={isEnhancing}
        enhancerTask={enhancerTask}
        setEnhancerTask={setEnhancerTask}
        enhancerQuality={enhancerQuality}
        setEnhancerQuality={setEnhancerQuality}
        enhancerStyle={enhancerStyle}
        setEnhancerStyle={setEnhancerStyle}
        enhancerPrompt={enhancerPrompt}
        onGenerateEnhancerPrompt={handleGenerateEnhancerPrompt}
        // Editor Props
        editorImage={editorImage}
        handleEditorFileSelect={handleEditorFileSelect}
        removeEditorImage={removeEditorImage}
        onEditImage={handleEditImage}
        isEditing={isEditing}
        onEditorReset={handleEditorReset}
        editorPrompt={editorPrompt}
        setEditorPrompt={setEditorPrompt}
        editorAccessoryImages={editorAccessoryImages}
        handleEditorAccessoryFileSelect={handleEditorAccessoryFileSelect}
        removeEditorAccessoryImage={removeEditorAccessoryImage}
        editorAspectRatio={editorAspectRatio}
        setEditorAspectRatio={setEditorAspectRatio}
        // Angle Props
        angles={CAMERA_ANGLES}
        onApplyAngle={handleApplyAngle}
        activePresetName={activePresetName}
        activeAngleName={activeAngleName}
      />
      {renderActiveTab()}
    </div>
  );
}