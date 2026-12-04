import { useEffect, useRef, useState } from 'react';
import type { ModelAsset } from './models.ts';
import styles from './Showroom.module.css';

type Status = 'loading' | 'ready' | 'error';

interface ModelViewerProps {
  model: ModelAsset;
  label: string;
  /** Slow auto-rotation; off with reduced motion or effects disabled. */
  animate: boolean;
}

/**
 * WebGL viewer for an optional GLB (lazy-loaded with three.js). Drag to
 * rotate, scroll or pinch to zoom. Any failure falls back to a message: the
 * official photo remains available in the other modes.
 */
export default function ModelViewer({ model, label, animate }: ModelViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let disposed = false;
    let cleanup: () => void = () => undefined;

    void (async () => {
      try {
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
        if (disposed) return;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
        renderer.shadowMap.enabled = true;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        element.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
        camera.position.set(2.6, 1.2, 3.2);

        scene.add(new THREE.HemisphereLight(0xdfefff, 0x1a1f2a, 1.4));
        const key = new THREE.DirectionalLight(0xffffff, 2.4);
        key.position.set(3, 5, 2);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0x66e6ff, 1.2);
        rim.position.set(-3, 2, -3);
        scene.add(rim);

        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(3, 64),
          new THREE.ShadowMaterial({ opacity: 0.35 }),
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        scene.add(floor);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.enablePan = false;
        controls.minDistance = 1.2;
        controls.maxDistance = 7;
        controls.maxPolarAngle = Math.PI / 2 - 0.05;
        controls.autoRotate = animate;
        controls.autoRotateSpeed = 0.8;
        controls.target.set(0, 0.6, 0);

        const gltf = await new GLTFLoader().loadAsync(model.src);
        if (disposed) {
          renderer.dispose();
          return;
        }
        const root = gltf.scene;
        root.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
        });
        // Normalise: largest side = 2 units, resting on the floor, centred.
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const scale = 2 / Math.max(size.x, size.y, size.z, 1e-6);
        root.scale.setScalar(scale);
        const fitted = new THREE.Box3().setFromObject(root);
        const centre = fitted.getCenter(new THREE.Vector3());
        root.position.set(-centre.x, -fitted.min.y, -centre.z);
        // Frame the whole model from a three-quarter view, whatever its shape.
        const sphere = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
        const distance = (sphere.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.1;
        controls.target.copy(sphere.center);
        camera.position
          .copy(sphere.center)
          .add(new THREE.Vector3(0.62, 0.3, 0.73).multiplyScalar(distance));
        controls.maxDistance = distance * 2;
        controls.minDistance = sphere.radius * 0.8;
        scene.add(root);

        const resize = () => {
          const { clientWidth: w, clientHeight: h } = element;
          renderer.setSize(w, h, false);
          camera.aspect = w / Math.max(h, 1);
          camera.updateProjectionMatrix();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(element);
        resize();
        renderer.setAnimationLoop(() => {
          controls.update();
          renderer.render(scene, camera);
        });
        setStatus('ready');

        cleanup = () => {
          renderer.setAnimationLoop(null);
          observer.disconnect();
          controls.dispose();
          scene.traverse((node) => {
            if (node instanceof THREE.Mesh) {
              node.geometry.dispose();
              const materials: unknown[] = Array.isArray(node.material)
                ? node.material
                : [node.material];
              for (const material of materials)
                if (material instanceof THREE.Material) material.dispose();
            }
          });
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch {
        if (!disposed) setStatus('error');
      }
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [model.src, animate]);

  return (
    <div className={styles.viewer} data-status={status}>
      <div ref={host} className={styles.viewerCanvas} role="img" aria-label={label} />
      {status === 'loading' && <p className={styles.viewerState}>Chargement du modèle 3D…</p>}
      {status === 'error' && (
        <p className={styles.viewerState} role="status">
          Le modèle 3D n’a pas pu être affiché sur cet appareil. Les photos officielles restent
          disponibles dans les modes Analyse, Studio et Loupe.
        </p>
      )}
    </div>
  );
}
