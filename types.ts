
export type AspectRatio = "Auto" | "9:16" | "16:9" | "3:4" | "4:3" | "1:1";
export type OutputFormat = "PNG" | "JPG" | "WEBP";
export type Quality = "DCI 4K" | "8K" | "10K";
export type EditorAspectRatio = "Auto" | "1:1" | "3:4" | "4:3" | "9:16" | "16:9";

export interface StudioConfig {
  characterDescription: string;
  lockDna: boolean;
  sketchDescription: string;
  contextDescription: string;
  generalInstructions: string;
  aspectRatio: AspectRatio;
  outputFormat: OutputFormat;
  quality: Quality;
  positivePrompt: string;
  negativePrompt: string;
}

export type UploadedFile = {
  name: string;
  dataUrl: string;
  mimeType: string;
};

export interface Preset {
  name: string;
  prompt: string;
  negative_prompt: string;
}

export interface Concept {
  concept_name: string;
  category: string;
  core_DNA: {
    theme: string;
    tone: string;
    lighting: string;
    camera: string;
    detail_level: string;
  };
  presets: Preset[];
  modules: {
    environment_kits: string[];
    accessory_kits: string[];
    pose_hair_kits: string[];
  };
  prompt_snippets: {
    [key: string]: string;
  };
}

export interface CameraAngle {
  name: string;
  prompt: string;
}
