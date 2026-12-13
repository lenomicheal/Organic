const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function uploadProductImage(file: File): Promise<string> {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Image upload is not configured. Set the Cloudinary cloud name and unsigned upload preset."
    );
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("Choose an image file.");
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("Image must be 5 MB or smaller.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: "POST", body: formData }
  );

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("Image upload returned an invalid response.");
  }

  if (!response.ok) {
    const uploadError =
      isRecord(result) && isRecord(result.error) ? result.error.message : null;
    throw new Error(
      typeof uploadError === "string" ? uploadError : "Could not upload image."
    );
  }

  if (!isRecord(result) || typeof result.secure_url !== "string") {
    throw new Error("Image upload did not return a secure image URL.");
  }

  const imageUrl = new URL(result.secure_url);
  if (imageUrl.protocol !== "https:" || imageUrl.hostname !== "res.cloudinary.com") {
    throw new Error("Image upload returned an unexpected image URL.");
  }

  return imageUrl.toString();
}
