package se.beatblobs.app;

import android.app.Activity;
import android.content.Context;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import android.webkit.JavascriptInterface;

/** Bounded, one-shot combo feedback for the local game. No arbitrary patterns from JS. */
public final class HapticBridge {
    private final Activity activity;
    private final Vibrator vibrator;
    private boolean foreground = false; // only accessed on Android's main thread

    @SuppressWarnings("deprecation")
    public HapticBridge(Activity activity) {
        this.activity = activity;
        Vibrator v = null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager manager = activity.getSystemService(VibratorManager.class);
            if (manager != null) v = manager.getDefaultVibrator();
        } else {
            v = (Vibrator) activity.getSystemService(Context.VIBRATOR_SERVICE);
        }
        vibrator = v;
    }

    /** The Activity invokes this on its UI thread on pause/resume. */
    public void setForeground(boolean value) {
        foreground = value;
        if (!value) cancelNow();
    }

    @JavascriptInterface
    public void streak(int tier) {
        if (tier < 1 || tier > 5) return;
        activity.runOnUiThread(() -> play(tier));
    }

    @JavascriptInterface
    public void cancel() {
        activity.runOnUiThread(this::cancelNow);
    }

    @SuppressWarnings("deprecation")
    private void play(int tier) {
        try {
            if (!foreground || vibrator == null || !vibrator.hasVibrator()) return;
            if (Settings.System.getInt(activity.getContentResolver(),
                    Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) == 0) return;
            final long[] timing;
            final int[] amplitudes;
            switch (tier) {
                case 1:
                    timing = new long[]{0, 70};
                    amplitudes = new int[]{0, 200};
                    break;
                case 2:
                    timing = new long[]{0, 65, 40, 80};
                    amplitudes = new int[]{0, 180, 0, 220};
                    break;
                case 3:
                    timing = new long[]{0, 80, 45, 110};
                    amplitudes = new int[]{0, 155, 0, 200};
                    break;
                case 4:
                    timing = new long[]{0, 90, 40, 90, 40, 130};
                    amplitudes = new int[]{0, 180, 0, 210, 0, 255};
                    break;
                case 5:
                    timing = new long[]{0, 150};
                    amplitudes = new int[]{0, 255};
                    break;
                default:
                    return;
            }
            VibrationEffect effect = vibrator.hasAmplitudeControl()
                    ? VibrationEffect.createWaveform(timing, amplitudes, -1)
                    : VibrationEffect.createWaveform(timing, -1);
            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
            vibrator.vibrate(effect, attrs);
        } catch (RuntimeException ignored) {
            // Tablets without haptics, and OEM-specific limitations, never affect gameplay.
        }
    }

    private void cancelNow() {
        try {
            if (vibrator != null) vibrator.cancel();
        } catch (RuntimeException ignored) { }
    }
}
