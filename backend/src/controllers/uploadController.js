
import cloudinary from "../config/cloudinary.js";
import { asyncHandler } from "../utils/helpers.js";

export const uploadMenuImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "Please select an image to upload.",
    });
  }

  const imageUrl = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "pojangmacha/menu",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );

    stream.end(req.file.buffer);
  });

  res.status(201).json({
    message: "Image uploaded successfully.",
    imageUrl,
  });
});
