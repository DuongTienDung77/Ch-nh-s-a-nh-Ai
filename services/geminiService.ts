

import { GoogleGenAI, Modality, Part } from "@google/genai";
import type { StudioConfig, UploadedFile, Preset, EditorAspectRatio } from '../types';

if (!process.env.API_KEY) {
  throw new Error("Missing API_KEY in environment variables.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getBase64 = (dataUrl: string) => dataUrl.split(',')[1];

const getImageDimensions = (dataUrl: string): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = (err) => {
      reject(new Error("Could not load image to determine dimensions."));
    };
    img.src = dataUrl;
  });
};

export async function analyzeImage(file: UploadedFile): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { text: "Analyze this image in detail, providing a comprehensive description of its content, composition, and style." },
          { inlineData: { mimeType: file.mimeType, data: getBase64(file.dataUrl) } },
        ],
      },
    });
    return response.text;
  } catch (error) {
    console.error("Error analyzing image:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to analyze image: ${error.message}`);
    }
    throw new Error("An unknown error occurred while analyzing the image.");
  }
}

export async function generateImage(
  config: StudioConfig,
  images: {
    characterImages: UploadedFile[];
    sketchImages: UploadedFile[];
    contextImage: UploadedFile | null;
  }
): Promise<string> {
  try {
    const parts: Part[] = [];

    const mainInstruction = `Your primary task is to generate a photorealistic image of a specific person, applying a new style of clothing, accessories, and background.

**CRUCIAL RULE: You MUST preserve the identity, face, and body of the person from the 'Character Reference Image(s)'. Do not change the person. The final image must be of the same person.**
`;
    parts.push({ text: mainInstruction });

    // 1. Define the Character
    parts.push({ text: "--- 1. The Character (Preserve this person's identity) ---" });
    if (images.characterImages.length > 0) {
        images.characterImages.forEach(img => {
            parts.push({ text: "Character Reference Image:" });
            parts.push({ inlineData: { mimeType: img.mimeType, data: getBase64(img.dataUrl) } });
        });
    }
    if (config.characterDescription) {
        parts.push({ text: `Character Description: ${config.characterDescription}` });
    }

    // 2. Define the Style to Apply
    parts.push({ text: "--- 2. The Style (Apply this style to the character) ---" });
    if (images.sketchImages.length > 0) {
        images.sketchImages.forEach(img => {
            parts.push({ text: "Style Reference Image (clothing, accessories, etc.):" });
            parts.push({ inlineData: { mimeType: img.mimeType, data: getBase64(img.dataUrl) } });
        });
    }
    if (config.sketchDescription) {
        parts.push({ text: `Style Description: ${config.sketchDescription}` });
    }

    // 3. Define the Background
    parts.push({ text: "--- 3. The Background (Place the character in this setting) ---" });
    if (images.contextImage) {
        parts.push({ text: "Background Reference Image:" });
        parts.push({ inlineData: { mimeType: images.contextImage.mimeType, data: getBase64(images.contextImage.dataUrl) } });
    }
    if (config.contextDescription) {
        parts.push({ text: `Background Description: ${config.contextDescription}` });
    }

    // 4. Final Composition & Constraints
    let finalInstructions = `--- 4. Final Composition & Constraints ---\n`;
    if (config.generalInstructions) {
        finalInstructions += `\nGeneral Instructions: ${config.generalInstructions}\n`;
    }
    finalInstructions += `\n---Positive Prompt---\n${config.positivePrompt}`;
    if (config.negativePrompt) {
        finalInstructions += `\n\n---Negative Prompt (Things to Avoid)---\n${config.negativePrompt}`;
    }
    parts.push({ text: finalInstructions });


    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        const mimeType = part.inlineData.mimeType;
        return `data:${mimeType};base64,${base64ImageBytes}`;
      }
    }
    
    throw new Error("No images were generated from the model.");

  } catch (error) {
    console.error("Error generating image:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to generate image: ${error.message}`);
    }
    throw new Error("An unknown error occurred while generating the image.");
  }
}

export async function applyPostProcessing(
    originalImageUrl: string,
    preset: Preset,
    config: StudioConfig
  ): Promise<string> {
    try {
      const parts: Part[] = [];
      
      const mimeType = originalImageUrl.split(';')[0].split(':')[1];
      if (!mimeType) {
        throw new Error("Could not determine MIME type from image data URL.");
      }
      
      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: getBase64(originalImageUrl),
        },
      });
      
      let fullPrompt = `You are an expert art director. Re-style the provided image based on the following instructions. It is crucial to preserve the identity of the person in the image—do not change their face, body, or core characteristics. This is a re-styling, not a replacement.\n\n---Base Style---\n${config.positivePrompt}\n\n---Specific Art Direction---\n${preset.prompt}`;
      
      const negativePrompts = [config.negativePrompt, preset.negative_prompt].filter(Boolean).join(', ');

      if (negativePrompts) {
          fullPrompt += `\n\n---Things to Strictly Avoid---\n${negativePrompts}`;
      }

      parts.push({ text: fullPrompt });
  
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });
  
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64ImageBytes: string = part.inlineData.data;
          const mimeType = part.inlineData.mimeType;
          return `data:${mimeType};base64,${base64ImageBytes}`;
        }
      }
      
      throw new Error("No images were generated from the model during post-processing.");
  
    } catch (error) {
        console.error("Error applying post-processing:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to apply post-processing: ${error.message}`);
        }
        throw new Error("An unknown error occurred during post-processing.");
    }
}

export async function cropPortrait(
    originalImageUrl: string,
  ): Promise<string> {
    try {
      const parts: Part[] = [];
      
      const mimeType = originalImageUrl.split(';')[0].split(':')[1];
      if (!mimeType) {
        throw new Error("Could not determine MIME type from image data URL.");
      }
      
      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: getBase64(originalImageUrl),
        },
      });
      
      const cropPrompt = `Your sole task is to act as an expert photo editor and retoucher. You must re-compose and render the provided image into an ultra-sharp, 8K resolution vertical portrait with a 3:4 aspect ratio.

**CRITICAL INSTRUCTIONS:**
1.  **Framing:** The composition must be a 'head and chest' portrait ("chân dung từ đầu đến ngang ngực"). Frame the person from the top of their head down to their chest level.
2.  **Aspect Ratio:** The final image's aspect ratio MUST BE exactly 3:4 (vertical).
3.  **Quality & Resolution:** The output must be an ultra-detailed 8K resolution image. Maintain and enhance real human skin texture with visible pores, micro-details, and fine fabric fibers. Preserve authentic lighting and photorealistic clarity. Emphasize natural details around the eyes, lips, and hair without over-sharpening.
4.  **Preserve Identity:** DO NOT change the person, their face, expression, clothing, or pose. The final image must be of the same person with the same style.
5.  **No Style Alteration:** DO NOT alter the background, lighting, or original artistic style. This is a CROPPING, RE-COMPOSITION, and QUALITY ENHANCEMENT task ONLY.

**Things to Strictly Avoid (Negative Prompt):**
AI smoothing, plastic skin, wax texture, cartoon filter, HDR bloom, oversharp edges, fake highlights, digital noise, changing facial identity or symmetry, low resolution, full-body shot, incorrect aspect ratio.`;

      parts.push({ text: cropPrompt });
  
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });
  
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64ImageBytes: string = part.inlineData.data;
          const mimeType = part.inlineData.mimeType;
          return `data:${mimeType};base64,${base64ImageBytes}`;
        }
      }
      
      throw new Error("No images were generated from the model during portrait cropping.");
  
    } catch (error) {
        console.error("Error during portrait cropping:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to crop portrait: ${error.message}`);
        }
        throw new Error("An unknown error occurred during portrait cropping.");
    }
}

export async function applyCameraAngle(
  originalImageUrl: string,
  anglePrompt: string
): Promise<string> {
  try {
    const parts: Part[] = [];
    
    const mimeType = originalImageUrl.split(';')[0].split(':')[1];
    if (!mimeType) {
      throw new Error("Could not determine MIME type from image data URL.");
    }
    
    parts.push({
      inlineData: {
        mimeType: mimeType,
        data: getBase64(originalImageUrl),
      },
    });
    
    const generalInstruction = `CRITICAL AI INSTRUCTION BLOCK:
Preserve the original image's character, pose, outfit, lighting, and background.
ONLY change the camera angle, perspective, and framing according to the following formula.
DO NOT generate new content, change the pose, or alter the original elements.
All changes are strictly limited to camera position, direction, and crop.`;

    const fullPrompt = `${generalInstruction}\n\n--- Specific Camera Angle Instruction ---\n${anglePrompt}`;
    
    parts.push({ text: fullPrompt });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        const mimeType = part.inlineData.mimeType;
        return `data:${mimeType};base64,${base64ImageBytes}`;
      }
    }

    let refusalText = '';
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
          if (part.text) {
              refusalText = part.text;
              break;
          }
      }
    }
    if (refusalText) {
        throw new Error(`The model refused the request. Reason: ${refusalText}`);
    }
    
    throw new Error("No images were generated from the model while applying camera angle.");

  } catch (error) {
      console.error("Error applying camera angle:", error);
      if (error instanceof Error) {
          throw new Error(`Failed to apply camera angle: ${error.message}`);
      }
      throw new Error("An unknown error occurred during camera angle processing.");
  }
}

export async function extractItem(
  file: UploadedFile,
  description: string,
  style: 'Trải phẳng' | 'Treo trên móc' | 'Manocanh Vô hình'
): Promise<string> {
  try {
    const imagePart: Part = {
      inlineData: {
        mimeType: file.mimeType,
        data: getBase64(file.dataUrl),
      },
    };

    let styleInstruction = '';
    switch (style) {
      case 'Treo trên móc':
        styleInstruction = "Present the final item hanging naturally on a simple, modern clothes hanger against a clean, light gray studio background.";
        break;
      case 'Manocanh Vô hình':
        styleInstruction = "Present the final item on an 'invisible' or 'ghost' mannequin, giving it a 3D shape as if worn by a person, but with the person completely removed. The background should be a clean, light gray studio.";
        break;
      case 'Trải phẳng':
      default:
        styleInstruction = "Present the final item as a 'flat lay' photograph, neatly arranged on a clean, light gray studio background. It should look like it was photographed from directly above.";
        break;
    }

    const prompt = `You are an expert AI photo editor for e-commerce. Your task is to meticulously isolate a specific item from the provided image, remove the person/background, and reconstruct the item as a complete, professional product shot.

Item to Isolate: ${description || 'Isolate the most prominent piece of clothing or the central object in the image.'}

Output Style: ${styleInstruction}

**CRITICAL INSTRUCTION**: Reconstruct any parts of the item that were occluded in the original photo (e.g., the back of the collar, the area behind an arm). The final product must look whole and photorealistic, ready for an e-commerce website. Avoid any text, watermarks, or logos.

**Universal Photorealism Rules**:
- The final image must be indistinguishable from a high-resolution DSLR photograph.
- Fabric: Ensure fabric has authentic textures, seams, and natural wrinkles.
- Lighting & Shadows: Use realistic light sources. Shadows must be soft and fall naturally.
- Background: The background MUST be a clean, neutral, light gray studio background.
- Overall Realism: Add subtle imperfections for a natural feel.
- Negative Prompt (Strictly Avoid): distorted anatomy, unrealistic shadows, blurred edges, halo artifacts, over-smoothed textures, cartoonish, anime, CGI, 3d, fake, blurry, low quality, jpeg artifacts, ugly, duplicate, morbid.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [imagePart, { text: prompt }] },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        const mimeType = part.inlineData.mimeType;
        return `data:${mimeType};base64,${base64ImageBytes}`;
      }
    }

    throw new Error("No image was generated by the model for item extraction.");
  } catch (error) {
    console.error("Error extracting item:", error);
    if (error instanceof Error) {
      throw new Error(`Failed to extract item: ${error.message}`);
    }
    throw new Error("An unknown error occurred during item extraction.");
  }
}

export async function describeImageContext(file: UploadedFile): Promise<string> {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: file.mimeType,
                            data: getBase64(file.dataUrl),
                        },
                    },
                    {
                        text: `Analyze this image in detail. Describe its background, setting, lighting, color palette, textures, and overall artistic style. Focus on the elements that would be needed to realistically reconstruct a part of the scene if an object were removed. Provide a concise but comprehensive description. For example: "A fine-art campaign set with a pastel green wall, organic curved tree branches, lush leaves, and colorful birds in soft natural light. The style is high-end editorial with a velvet texture rendering and cinematic balance."`
                    }
                ]
            },
        });
        const description = response.text;
        if (!description) {
            throw new Error("AI could not generate a description for the image.");
        }
        return description;
    } catch(error) {
        console.error("Error calling Gemini API for description:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to analyze image with AI. ${error.message}`);
        }
        throw new Error("Failed to analyze image with AI. An unknown error occurred.");
    }
}

export async function processInpainting(
    imageFile: UploadedFile,
    prompt: string,
    maskDataUrl: string | null
): Promise<string> {
    try {
        const parts: Part[] = [
            {
                inlineData: {
                    data: getBase64(imageFile.dataUrl),
                    mimeType: imageFile.mimeType,
                },
            },
        ];

        if (maskDataUrl) {
            parts.push({
                inlineData: {
                    data: getBase64(maskDataUrl),
                    mimeType: 'image/png',
                },
            });
        }

        parts.push({ text: prompt });

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        let base64Result: string | null = null;
        let textResult: string | null = null;

        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData?.data) {
                    base64Result = part.inlineData.data;
                } else if (part.text) {
                    textResult = part.text;
                }
            }
        }

        if (!base64Result) {
            const refusalText = textResult ? ` AI reason: "${textResult}"` : "";
            throw new Error(`AI did not return an image. It might have refused the request.${refusalText}`);
        }
        
        return `data:image/png;base64,${base64Result}`;

    } catch (error) {
        console.error("Error calling Gemini API for inpainting:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to process image with AI. ${error.message}`);
        }
        throw new Error("Failed to process image with AI. An unknown error occurred.");
    }
}

export async function enhanceImage(
    file: UploadedFile,
    prompt: string,
  ): Promise<string> {
    try {
      const imagePart: Part = {
        inlineData: {
          mimeType: file.mimeType,
          data: getBase64(file.dataUrl),
        },
      };
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [imagePart, { text: prompt }] },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });
  
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64ImageBytes: string = part.inlineData.data;
          const mimeType = part.inlineData.mimeType;
          return `data:${mimeType};base64,${base64ImageBytes}`;
        }
      }
  
      throw new Error("No image was generated by the model for image enhancement.");
  
    } catch (error) {
      console.error("Error enhancing image:", error);
      if (error instanceof Error) {
        throw new Error(`Failed to enhance image: ${error.message}`);
      }
      throw new Error("An unknown error occurred during image enhancement.");
    }
  }

export async function editImageWithPrompt(
    file: UploadedFile,
    prompt: string,
    accessoryFiles: UploadedFile[],
    aspectRatio: EditorAspectRatio
  ): Promise<string> {
    try {
      const parts: Part[] = [];

      let aspectRatioInstruction = '';
      if (aspectRatio === 'Auto') {
          const dimensions = await getImageDimensions(file.dataUrl);
          aspectRatioInstruction = `CRITICAL RULE - PRESERVE FRAME: The output image MUST have the exact same dimensions and aspect ratio as the original image (${dimensions.width}px by ${dimensions.height}px). Do not crop, zoom, or alter the original framing in any way. This is the most important rule.`;
      } else {
          aspectRatioInstruction = `CRITICAL RULE - ASPECT RATIO: The final output image's aspect ratio MUST BE exactly ${aspectRatio}. Re-compose the shot to fit this new aspect ratio while keeping the full subject visible and well-framed.`;
      }

      if (accessoryFiles.length === 0) {
        // Simple text-based edit
        parts.push({
          inlineData: {
            mimeType: file.mimeType,
            data: getBase64(file.dataUrl),
          },
        });
        const finalPrompt = `${prompt}\n\n${aspectRatioInstruction}`;
        parts.push({ text: finalPrompt });

      } else {
        // Virtual try-on task
        const tryOnPrompt = `You are an expert AI virtual try-on artist. Your primary task is to dress the person from the 'Reference Image' with the clothing from the 'Clothing/Accessory Image(s)'.

**--- ABSOLUTE CRITICAL RULES ---**
1.  **FRAME & ASPECT RATIO:** ${aspectRatioInstruction}
2.  **PRESERVE IDENTITY & POSE:** You MUST keep the person's face, body, identity, and pose exactly the same as in the 'Reference Image'. Do not change the person's appearance or how they are standing/sitting.
3.  **PRESERVE BACKGROUND:** You MUST keep the original background from the 'Reference Image'. Do not change the setting, lighting, or any objects in the background.

**--- TASK ---**
-   Seamlessly replace the clothing on the person in the 'Reference Image' with the item(s) from the 'Clothing/Accessory Image(s)'.
-   The new clothing must fit the person's body and pose naturally, adopting realistic wrinkles, shadows, and lighting that matches the original photo's environment.
-   Follow any additional user instructions provided in the 'General Instructions' text prompt.

---

**1. Reference Image (The Person, Frame, and Background to preserve):**`;

        parts.push({ text: tryOnPrompt });
        parts.push({
          inlineData: {
            mimeType: file.mimeType,
            data: getBase64(file.dataUrl),
          },
        });

        parts.push({ text: "\n--- 2. Clothing/Accessory Image(s) (Items to wear): ---" });
        accessoryFiles.forEach(accFile => {
          parts.push({
            inlineData: {
              mimeType: accFile.mimeType,
              data: getBase64(accFile.dataUrl),
            },
          });
        });

        parts.push({ text: `\n--- 3. General Instructions: ---\n${prompt || 'Apply the clothing and accessories to the person naturally.'}` });
      }
  
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });
  
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64ImageBytes: string = part.inlineData.data;
          const mimeType = part.inlineData.mimeType;
          return `data:${mimeType};base64,${base64ImageBytes}`;
        }
      }
  
      let refusalText = '';
      for (const part of response.candidates[0].content.parts) {
        if (part.text) {
          refusalText = part.text;
          break;
        }
      }
      if (refusalText) {
        throw new Error(`The model refused the request. Reason: ${refusalText}`);
      }
  
      throw new Error("No image was generated by the model for image editing.");
  
    } catch (error) {
      console.error("Error editing image with prompt:", error);
      if (error instanceof Error) {
        throw new Error(`Failed to edit image: ${error.message}`);
      }
      throw new Error("An unknown error occurred during image editing.");
    }
}
