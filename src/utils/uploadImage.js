const { randomUUID } = require("node:crypto");

const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

function uploadToCloudinary(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      options,
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    Readable.from(buffer).pipe(stream);
  });
}

function uploadImage(buffer) {
  return uploadToCloudinary(buffer, {
    folder: "adya/products",
    resource_type: "image",
    transformation: [{ quality: "auto", fetch_format: "auto" }],
  });
}

function uploadSiteImage(buffer, assetType) {
  if (!["logo", "favicon"].includes(assetType)) throw new Error("Invalid website asset type");
  return uploadToCloudinary(buffer, {
    public_id: `mariet-lareine/site-settings/${assetType}-${randomUUID()}`,
    overwrite: false,
    resource_type: "image",
    transformation: [{ quality: "auto", fetch_format: "auto" }],
  });
}

module.exports = {
  uploadImage,
  uploadSiteImage,
};
