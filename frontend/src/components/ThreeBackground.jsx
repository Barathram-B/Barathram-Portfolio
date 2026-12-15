import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const ThreeBackground = () => {
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.z = 4.6;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    const createParticleTexture = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gradient.addColorStop(0.25, 'rgba(168, 85, 247, 0.85)');
      gradient.addColorStop(0.55, 'rgba(124, 58, 237, 0.35)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(canvas);
    };
    const particleTexture = createParticleTexture();

    const particleCount = 1200;
    const sphereGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const scaleFactors = new Float32Array(particleCount);
    const radius = 1.48;
    for (let i = 0; i < particleCount; i++) {
      const k = i + 0.5;
      const phi = Math.acos(1 - (2 * k) / particleCount);
      const theta = Math.PI * (1 + 5 ** 0.5) * k;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
      scaleFactors[i] = phi * theta;
    }
    sphereGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const pointsMaterial = new THREE.PointsMaterial({
      size: 0.1,
      color: 0xc084fc,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: particleTexture,
    });
    const particleSphere = new THREE.Points(sphereGeometry, pointsMaterial);
    mainGroup.add(particleSphere);

    const ringCount = 600;
    const ringGeometry = new THREE.BufferGeometry();
    const ringPositions = new Float32Array(ringCount * 3);
    for (let i = 0; i < ringCount; i++) {
      const angle = (i / ringCount) * Math.PI * 2;
      const r = 1.88 + (Math.random() - 0.5) * 0.36;
      ringPositions[i * 3] = Math.cos(angle) * r;
      ringPositions[i * 3 + 1] = (Math.random() - 0.5) * 0.14;
      ringPositions[i * 3 + 2] = Math.sin(angle) * r;
    }
    ringGeometry.setAttribute('position', new THREE.BufferAttribute(ringPositions, 3));

    const ringMaterial = new THREE.PointsMaterial({
      size: 0.08,
      color: 0x818cf8,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: particleTexture,
    });
    const outerRing = new THREE.Points(ringGeometry, ringMaterial);
    outerRing.rotation.x = Math.PI / 4;
    outerRing.rotation.y = Math.PI / 6;
    mainGroup.add(outerRing);

    const bgCount = 200;
    const bgGeometry = new THREE.BufferGeometry();
    const bgPositions = new Float32Array(bgCount * 3);
    for (let i = 0; i < bgCount; i++) {
      bgPositions[i * 3] = (Math.random() - 0.5) * 10;
      bgPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      bgPositions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    bgGeometry.setAttribute('position', new THREE.BufferAttribute(bgPositions, 3));

    const bgMaterial = new THREE.PointsMaterial({
      size: 0.12,
      color: 0xa855f7,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: particleTexture,
    });
    const bgParticles = new THREE.Points(bgGeometry, bgMaterial);
    scene.add(bgParticles);

    const applyThemePalette = () => {
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      const blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;

      pointsMaterial.color.setHex(isLight ? 0x6d28d9 : 0xc084fc);
      pointsMaterial.blending = blending;
      pointsMaterial.opacity = isLight ? 0.85 : 1;
      pointsMaterial.needsUpdate = true;

      ringMaterial.color.setHex(isLight ? 0x4f46e5 : 0x818cf8);
      ringMaterial.blending = blending;
      ringMaterial.opacity = isLight ? 0.65 : 0.7;
      ringMaterial.needsUpdate = true;

      bgMaterial.color.setHex(isLight ? 0x7c3aed : 0xa855f7);
      bgMaterial.blending = blending;
      bgMaterial.opacity = isLight ? 0.35 : 0.4;
      bgMaterial.needsUpdate = true;
    };

    applyThemePalette();
    const themeObserver = new MutationObserver(applyThemePalette);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;
    const onMouseMove = (event) => {
      const rect = container.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      targetY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    window.addEventListener('mousemove', onMouseMove);

    const clock = new THREE.Clock();
    let animationFrameId;
    const tick = () => {
      const elapsedTime = clock.getElapsedTime();
      particleSphere.rotation.y = elapsedTime * 0.08;
      outerRing.rotation.y = -elapsedTime * 0.04;
      bgParticles.rotation.y = elapsedTime * 0.02;

      const spherePositions = sphereGeometry.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        const idx = i * 3;
        const scaleVal = scaleFactors[i];
        const wave = Math.sin(elapsedTime * 1.5 + scaleVal) * 0.002;
        spherePositions[idx] += spherePositions[idx] * wave;
        spherePositions[idx + 1] += spherePositions[idx + 1] * wave;
        spherePositions[idx + 2] += spherePositions[idx + 2] * wave;
      }
      sphereGeometry.attributes.position.needsUpdate = true;

      mouseX += (targetX - mouseX) * 0.05;
      mouseY += (targetY - mouseY) * 0.05;
      mainGroup.rotation.y = mouseX * 0.5;
      mainGroup.rotation.x = -mouseY * 0.5;

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(tick);
    };
    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', onMouseMove);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      if (container && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      scene.clear();
      sphereGeometry.dispose();
      ringGeometry.dispose();
      bgGeometry.dispose();
      pointsMaterial.dispose();
      ringMaterial.dispose();
      bgMaterial.dispose();
      particleTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={mountRef} className="absolute inset-0 w-full h-full z-0 overflow-hidden pointer-events-auto" />
  );
};

export default ThreeBackground;
