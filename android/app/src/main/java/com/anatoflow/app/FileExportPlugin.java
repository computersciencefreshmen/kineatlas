package com.anatoflow.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

@CapacitorPlugin(name = "FileExport")
public class FileExportPlugin extends Plugin {

    private static String sanitizeFilename(String rawName, String fallback) {
        String candidate = rawName == null ? "" : rawName.trim();
        if (candidate.isEmpty()) {
            return fallback;
        }
        String clean = candidate.replaceAll("[^a-zA-Z0-9._-]", "_");
        return clean.isEmpty() ? fallback : clean;
    }

    private static byte[] decodeBase64Payload(String base64Input) {
        if (base64Input == null) {
            return new byte[0];
        }
        String trimmed = base64Input.trim();
        int commaIdx = trimmed.indexOf(',');
        if (trimmed.startsWith("data:") && commaIdx > 0) {
            trimmed = trimmed.substring(commaIdx + 1);
        }
        return Base64.decode(trimmed, Base64.DEFAULT);
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        String filename = sanitizeFilename(call.getString("filename"), "anatoflow-export.png");
        String mimeType = call.getString("mimeType");
        if (mimeType == null || mimeType.trim().isEmpty()) {
            mimeType = filename.toLowerCase().endsWith(".svg") ? "image/svg+xml" : "image/png";
        }
        String base64Data = call.getString("base64Data");
        if (base64Data == null || base64Data.trim().isEmpty()) {
            call.reject("base64Data is required");
            return;
        }

        byte[] bytes;
        try {
            bytes = decodeBase64Payload(base64Data);
        } catch (IllegalArgumentException err) {
            call.reject("Invalid base64 payload: " + err.getMessage());
            return;
        }

        if (bytes.length == 0) {
            call.reject("Decoded export file is empty");
            return;
        }

        boolean isRasterImage = mimeType.startsWith("image/") && !"image/svg+xml".equalsIgnoreCase(mimeType);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentResolver resolver = getContext().getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
            values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
            String folder = isRasterImage
                ? Environment.DIRECTORY_PICTURES + "/AnatoFlow"
                : Environment.DIRECTORY_DOWNLOADS + "/AnatoFlow";
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, folder);
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);

            Uri collection = isRasterImage
                ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                : MediaStore.Downloads.EXTERNAL_CONTENT_URI;

            Uri itemUri = resolver.insert(collection, values);
            if (itemUri == null) {
                call.reject("Unable to create MediaStore destination");
                return;
            }

            try (OutputStream out = resolver.openOutputStream(itemUri)) {
                if (out == null) {
                    throw new IOException("MediaStore output stream was null");
                }
                out.write(bytes);
                out.flush();
            } catch (IOException err) {
                resolver.delete(itemUri, null, null);
                call.reject("Failed to write exported file: " + err.getMessage());
                return;
            }

            ContentValues finishValues = new ContentValues();
            finishValues.put(MediaStore.MediaColumns.IS_PENDING, 0);
            resolver.update(itemUri, finishValues, null, null);

            JSObject res = new JSObject();
            res.put("saved", true);
            res.put("location", folder + "/" + filename);
            res.put("uri", itemUri.toString());
            call.resolve(res);
            return;
        }

        // Legacy API < 29 fallback into app cache exports directory
        try {
            File exportDir = new File(getContext().getCacheDir(), "exports");
            if (!exportDir.exists() && !exportDir.mkdirs()) {
                call.reject("Failed to create export directory");
                return;
            }
            File outFile = new File(exportDir, filename);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }
            Uri contentUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                outFile
            );
            JSObject res = new JSObject();
            res.put("saved", true);
            res.put("location", outFile.getAbsolutePath());
            res.put("uri", contentUri.toString());
            call.resolve(res);
        } catch (IOException err) {
            call.reject("Failed to write fallback export: " + err.getMessage());
        }
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String filename = sanitizeFilename(call.getString("filename"), "anatoflow-export.png");
        String mimeType = call.getString("mimeType");
        if (mimeType == null || mimeType.trim().isEmpty()) {
            mimeType = "application/octet-stream";
        }
        String base64Data = call.getString("base64Data");
        String title = call.getString("title");
        if (title == null || title.trim().isEmpty()) {
            title = "Share AnatoFlow Plate";
        }

        if (base64Data == null || base64Data.trim().isEmpty()) {
            call.reject("base64Data is required");
            return;
        }

        byte[] bytes;
        try {
            bytes = decodeBase64Payload(base64Data);
        } catch (IllegalArgumentException err) {
            call.reject("Invalid base64 payload: " + err.getMessage());
            return;
        }

        try {
            File exportDir = new File(getContext().getCacheDir(), "exports");
            if (!exportDir.exists() && !exportDir.mkdirs()) {
                call.reject("Failed to create share cache directory");
                return;
            }
            File outFile = new File(exportDir, filename);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }

            Uri contentUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                outFile
            );

            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType(mimeType);
            shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, filename);
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(shareIntent, title);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(chooser);

            JSObject res = new JSObject();
            res.put("shared", true);
            call.resolve(res);
        } catch (Exception err) {
            call.reject("Failed to share file: " + err.getMessage());
        }
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String rawUrl = call.getString("url");
        if (rawUrl == null || rawUrl.trim().isEmpty()) {
            call.reject("url is required");
            return;
        }
        String trimmed = rawUrl.trim();
        String lower = trimmed.toLowerCase();
        if (!lower.startsWith("https://") && !lower.startsWith("mailto:")) {
            call.reject("Only https:// and mailto: URLs are permitted");
            return;
        }

        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(trimmed));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Exception err) {
            call.reject("Unable to open URL: " + err.getMessage());
        }
    }
}
