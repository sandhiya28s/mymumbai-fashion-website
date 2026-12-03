export type MediaResourceType = "image" | "raw";

export type MediaAsset = {
  id: string;
  publicId: string;
  url: string;
  resourceType: MediaResourceType;
  format: string;
  bytes: number;
  originalFilename: string;
  createdAt: string;
};
