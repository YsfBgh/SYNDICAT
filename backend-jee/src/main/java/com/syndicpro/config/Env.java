package com.syndicpro.config;

import java.io.BufferedReader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

public final class Env {
    private static final Map<String, String> FILE_VALUES = loadFiles();

    private Env() {
    }

    public static String get(String key) {
        String systemValue = System.getenv(key);
        if (systemValue != null && !systemValue.isBlank()) {
            return systemValue;
        }
        return FILE_VALUES.get(key);
    }

    public static String get(String key, String fallback) {
        String value = get(key);
        return value == null || value.isBlank() ? fallback : value;
    }

    public static boolean isProduction() {
        String profile = get("APP_ENV", get("NODE_ENV", "dev"));
        return "prod".equalsIgnoreCase(profile) || "production".equalsIgnoreCase(profile);
    }

    private static Map<String, String> loadFiles() {
        Map<String, String> values = new HashMap<>();
        readFile(values, Path.of(".env"));
        readFile(values, Path.of("..", "server", ".env"));
        return values;
    }

    private static void readFile(Map<String, String> values, Path path) {
        if (!Files.exists(path)) {
            return;
        }
        try (BufferedReader reader = Files.newBufferedReader(path)) {
            String line;
            while ((line = reader.readLine()) != null) {
                String trimmed = line.trim();
                if (trimmed.isEmpty() || trimmed.startsWith("#") || !trimmed.contains("=")) {
                    continue;
                }
                int index = trimmed.indexOf('=');
                String key = trimmed.substring(0, index).trim();
                String value = trimmed.substring(index + 1).trim();
                values.putIfAbsent(key, value);
            }
        } catch (Exception error) {
            throw new IllegalStateException("Cannot read env file " + path, error);
        }
    }
}
