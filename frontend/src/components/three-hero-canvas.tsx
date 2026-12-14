"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function ThreeHeroCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let frameId = 0;

    try {
      const scene = new THREE.Scene();
      const width = container.clientWidth || 800;
      const height = container.clientHeight || 480;

      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 0, 7.5);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.appendChild(renderer.domElement);

      // Lighting using the exact royal-to-ice blue + cyan palette
      const ambient = new THREE.AmbientLight(0xcbe9fd, 1.4);
      scene.add(ambient);

      const dirLight1 = new THREE.DirectionalLight(0x3781fc, 2.4);
      dirLight1.position.set(5, 5, 5);
      scene.add(dirLight1);

      const dirLight2 = new THREE.PointLight(0x00d4ff, 3.0, 20);
      dirLight2.position.set(-4, -2, 4);
      scene.add(dirLight2);

      // Central Liquid-Glass TorusKnot
      const knotGeo = new THREE.TorusKnotGeometry(1.45, 0.42, 160, 28);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x1951fc,
        emissive: 0x03195b,
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.1,
        transmission: 0.65,
        thickness: 0.9,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.88,
      });
      const knot = new THREE.Mesh(knotGeo, glassMat);
      knot.position.set(1.8, 0.1, 0);
      scene.add(knot);

      // Floating Liquid Glass Spheres
      const spheres: THREE.Mesh[] = [];
      const sphereSpecs = [
        { r: 0.55, x: -0.2, y: 1.5, z: -1.0, color: 0x3781fc },
        { r: 0.38, x: 3.4, y: -1.3, z: 0.6, color: 0xcbe9fd },
        { r: 0.28, x: 0.6, y: -1.6, z: 1.1, color: 0x0b2cb1 },
      ];
      for (const sp of sphereSpecs) {
        const geo = new THREE.SphereGeometry(sp.r, 32, 32);
        const mat = new THREE.MeshPhysicalMaterial({
          color: sp.color,
          roughness: 0.1,
          metalness: 0.08,
          clearcoat: 1,
          transparent: true,
          opacity: 0.8,
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(sp.x, sp.y, sp.z);
        scene.add(m);
        spheres.push(m);
      }

      // Subtle floating particle field
      const count = 180;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 14;
      }
      const partGeo = new THREE.BufferGeometry();
      partGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const partMat = new THREE.PointsMaterial({
        color: 0x3781fc,
        size: 0.045,
        transparent: true,
        opacity: 0.65,
      });
      const particles = new THREE.Points(partGeo, partMat);
      scene.add(particles);

      let targetX = 0;
      let targetY = 0;
      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.6;
        targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.6;
      };
      window.addEventListener("pointermove", onPointerMove);

      const onResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 480;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", onResize);

      const clock = new THREE.Clock();
      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        knot.rotation.x = t * 0.22 + targetY * 0.4;
        knot.rotation.y = t * 0.34 + targetX * 0.4;
        spheres.forEach((s, idx) => {
          s.position.y += Math.sin(t * 1.1 + idx) * 0.0025;
        });
        particles.rotation.y = t * 0.03;
        renderer?.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("resize", onResize);
        renderer?.dispose();
        if (renderer?.domElement && container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      // Graceful fallback when WebGL is unavailable (e.g. JSDOM tests)
      return undefined;
    }
  }, []);

  return <div ref={containerRef} className="absolute inset-0 pointer-events-none" aria-hidden="true" />;
}
