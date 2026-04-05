import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3Client = new S3Client({
    region: "auto",
    endpoint: process.env.CLOUDFLARE_R2_ENDPOINT as string,
    credentials: {
        accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || "",
    },
});

const BUCKET_NAME = process.env.CLOUDFLARE_R2_BUCKET_NAME;

export const getPresignedUploadUrl = async (key: string, contentType: string) => {
    if (!BUCKET_NAME) throw new Error("Cloudflare R2 Bucket Name not configured");

    const command = new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        ContentType: contentType,
    });

    // URL expires in 1 hour
    return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
};

export const getPresignedDownloadUrl = async (key: string) => {
    if (!BUCKET_NAME) throw new Error("Cloudflare R2 Bucket Name not configured");

    const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
    });

    return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
};

export const deleteFromR2 = async (key: string) => {
    if (!BUCKET_NAME) throw new Error("Cloudflare R2 Bucket Name not configured");

    const command = new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
    });

    return await s3Client.send(command);
};
