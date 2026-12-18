/**
 * Official Sketchfab Viewer API controller for:
 *   "Human Brain Anatomy" by ItsKrish7 (f16900b437864560bce1c95348084ad8)
 *
 * Applies a dreamy soft lavender color palette + subtle translucent crystal-glass
 * touchup (ClearCoat, smooth RoughnessPBR, gentle Opacity, soft violet EmitColor)
 * while preserving the model's anatomical NormalMap / BumpMap / AO details!
 */

const SKETCHFAB_MODEL_UID = 'f16900b437864560bce1c95348084ad8';

export function initSketchfabBrain(iframeEl, { onReady, onError } = {}) {
  if (!iframeEl || typeof window.Sketchfab === 'undefined') {
    onError?.(new Error('Sketchfab Viewer API script not loaded'));
    return null;
  }

  let apiRef = null;
  let initialCamera = null;

  const client = new window.Sketchfab('1.12.1', iframeEl);

  client.init(SKETCHFAB_MODEL_UID, {
    autostart: 1,
    autospin: 0.16,
    transparent: 1,
    preload: 1,
    scrollwheel: 0,
    dnt: 1,
    ui_theme: 'light',
    ui_controls: 0,
    ui_infos: 0,
    ui_stop: 0,
    ui_inspector: 0,
    ui_watermark: 0,
    ui_watermark_link: 0,
    ui_hint: 0,
    ui_ar: 0,
    ui_help: 0,
    ui_settings: 0,
    ui_vr: 0,
    ui_fullscreen: 0,
    ui_annotations: 0,
    ui_loading: 0,
    ui_color: '7a5ce0',
    success(api) {
      apiRef = api;
      api.start();

      api.addEventListener('viewerready', () => {
        // Keep background cleanly transparent over our flowing lavender ribbons
        api.setBackground({ transparent: true }, () => {});

        // Capture initial camera for Reset button
        api.getCameraLookAt((err, cam) => {
          if (!err && cam) {
            initialCamera = { position: cam.position, target: cam.target };
          }
        });

        // Apply lavender color + subtle glass touchup to every material
        api.getMaterialList((err, materials) => {
          if (err || !Array.isArray(materials)) {
            onReady?.(api, []);
            return;
          }

          console.log('[AasMindCare] Sketchfab materials:', materials.map((m) => m.name));

          materials.forEach((mat, idx) => {
            const lower = (mat.name || '').toLowerCase();
            const isStemOrCereb =
              lower.includes('cerebel') ||
              lower.includes('stem') ||
              lower.includes('pons') ||
              lower.includes('medulla') ||
              lower.includes('spinal');

            // Linear RGB lavender tones matching the hero mockup strictly
            const lavenderAlbedo = isStemOrCereb
              ? [0.27, 0.19, 0.72] // slightly deeper periwinkle-lavender for cerebellum/stem
              : idx % 2 === 0
              ? [0.41, 0.31, 0.88] // airy luminous lavender
              : [0.35, 0.25, 0.82]; // balanced soft violet-lavender

            const ch = mat.channels || (mat.channels = {});

            // 1. Re-color Albedo to dreamy lavender while preserving Normal/Bump/AO folds!
            ch.AlbedoPBR = {
              ...(ch.AlbedoPBR || {}),
              enable: true,
              factor: 1.0,
              color: lavenderAlbedo,
            };
            // Remove baked pink/grey skin-tone texture so pure lavender shines cleanly
            // (NormalMap, BumpMap, AOPBR, and CavityPBR remain untouched for sharp folds!)
            if (ch.AlbedoPBR.texture) {
              delete ch.AlbedoPBR.texture;
            }

            // Also neutralize DiffuseColor/DiffusePBR if present
            if (ch.DiffuseColor) {
              ch.DiffuseColor.enable = true;
              ch.DiffuseColor.color = lavenderAlbedo;
              if (ch.DiffuseColor.texture) delete ch.DiffuseColor.texture;
            }
            if (ch.DiffusePBR) {
              ch.DiffusePBR.enable = true;
              ch.DiffusePBR.color = lavenderAlbedo;
              if (ch.DiffusePBR.texture) delete ch.DiffusePBR.texture;
            }

            // 2. Subtle glossy crystal-glass touchup (ClearCoat + soft smooth roughness)
            ch.RoughnessPBR = {
              enable: true,
              factor: 0.24,
            };
            ch.MetalnessPBR = {
              enable: true,
              factor: 0.06,
            };
            ch.ClearCoat = {
              enable: true,
              factor: 0.88,
              roughnessFactor: 0.11,
            };
            ch.SpecularF0 = {
              enable: true,
              factor: 0.72,
            };

            // 3. Very gentle translucent glass touchup (90% opacity — still rich & readable!)
            ch.Opacity = {
              enable: true,
              type: 'alphaBlend',
              factor: 0.90,
              ior: 1.46,
            };

            // 4. Delicate soft inner lavender glow matching the hero lighting
            ch.EmitColor = {
              enable: true,
              type: 'additive',
              factor: 0.22,
              color: [0.46, 0.34, 0.92],
            };

            // Ensure crisp cavity/AO depth stays rich in the cortical sulci
            if (ch.AOPBR && ch.AOPBR.enable) {
              ch.AOPBR.factor = 1.0;
              ch.AOPBR.occludeSpecular = true;
            }

            api.setMaterial(mat, (setErr) => {
              if (setErr) {
                console.warn('[AasMindCare] setMaterial warning:', mat.name, setErr);
              }
            });
          });

          // Gentle soft lighting enhancements via post-processing
          if (typeof api.setPostProcessing === 'function') {
            api.setPostProcessing(
              {
                enable: true,
                bloomEnable: true,
                bloomFactor: 0.18,
                bloomThreshold: 0.72,
                bloomRadius: 0.55,
                vignetteEnable: false,
              },
              () => {}
            );
          }

          onReady?.(api, materials);
        });
      });
    },
    error(err) {
      console.warn('[AasMindCare] Sketchfab init error:', err);
      onError?.(err);
    },
  });

  return {
    resetView() {
      if (apiRef && initialCamera) {
        apiRef.setCameraLookAt(initialCamera.position, initialCamera.target, 0.85, () => {});
      }
    },
    setAutoSpin(speed) {
      if (apiRef && typeof apiRef.setAutospin === 'function') {
        apiRef.setAutospin(speed);
      }
    },
  };
}
