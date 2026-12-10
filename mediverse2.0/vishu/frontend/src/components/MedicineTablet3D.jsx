import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function MedicineTablet3D() {
  const mountRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  const hoverRef = useRef(false);

  // Synchronize react hover state with ref for the loop
  useEffect(() => {
    hoverRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    if (!mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene setup
    const scene = new THREE.Scene();

    // 2. Camera setup - perspective camera with smooth depth
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    // 3. Renderer setup - antialias, alpha bg, shadow mapping
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // 4. Main capsule group (used for overall rotation, tilt, float)
    const capsuleGroup = new THREE.Group();
    scene.add(capsuleGroup);

    // 5. Materials definitions
    // Metallic glossy cyan material (Top half)
    const metallicMaterial = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9, // Medical Blue
      metalness: 0.9,
      roughness: 0.15,
      envMapIntensity: 2.0,
      flatShading: false,
    });

    // Glass transparent frosted material (Bottom half)
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
      roughness: 0.2,
      metalness: 0.1,
      transmission: 0.85, // Frosted glass transmission
      ior: 1.5,
      thickness: 1.2,
      specularIntensity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1
    });

    // Glowing core material
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0x14b8a6, // Teal/neon green core
      transparent: true,
      opacity: 0.8
    });

    // 6. Geometry construction for split capsule
    // We construct each half as a group containing a cylinder and a hemispherical dome.
    const radius = 0.7;
    const halfLength = 0.8;
    const segments = 32;

    // TOP HALF
    const topHalf = new THREE.Group();
    
    // Top Cylinder: starts at 0, goes up
    const cylinderGeoTop = new THREE.CylinderGeometry(radius, radius, halfLength, segments, 1, true);
    const cylinderTop = new THREE.Mesh(cylinderGeoTop, metallicMaterial);
    cylinderTop.position.y = halfLength / 2;
    cylinderTop.castShadow = true;
    cylinderTop.receiveShadow = true;
    topHalf.add(cylinderTop);

    // Top Dome (Hemisphere)
    const domeGeoTop = new THREE.SphereGeometry(radius, segments, segments, 0, Math.PI * 2, 0, Math.PI / 2);
    const domeTop = new THREE.Mesh(domeGeoTop, metallicMaterial);
    domeTop.position.y = halfLength;
    domeTop.castShadow = true;
    domeTop.receiveShadow = true;
    topHalf.add(domeTop);

    capsuleGroup.add(topHalf);

    // BOTTOM HALF
    const bottomHalf = new THREE.Group();

    // Bottom Cylinder: starts at 0, goes down
    const cylinderGeoBottom = new THREE.CylinderGeometry(radius, radius, halfLength, segments, 1, true);
    const cylinderBottom = new THREE.Mesh(cylinderGeoBottom, glassMaterial);
    cylinderBottom.position.y = -halfLength / 2;
    cylinderBottom.castShadow = true;
    cylinderBottom.receiveShadow = true;
    bottomHalf.add(cylinderBottom);

    // Bottom Dome (Hemisphere)
    const domeGeoBottom = new THREE.SphereGeometry(radius, segments, segments, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const domeBottom = new THREE.Mesh(domeGeoBottom, glassMaterial);
    domeBottom.position.y = -halfLength;
    domeBottom.castShadow = true;
    domeBottom.receiveShadow = true;
    bottomHalf.add(domeBottom);

    capsuleGroup.add(bottomHalf);

    // 7. GLOWING NANOTECH CORE (revealed when split open)
    const coreGeo = new THREE.SphereGeometry(0.35, segments, segments);
    const coreMesh = new THREE.Mesh(coreGeo, coreMaterial);
    scene.add(coreMesh); // Add directly to scene or capsule group depending on desired behavior

    // Glowing core point light
    const coreLight = new THREE.PointLight(0x06b6d4, 2, 8);
    scene.add(coreLight);

    // Inside bottom half nano-particles (floating medical beads)
    const beadsCount = 10;
    const beadsGroup = new THREE.Group();
    const beadMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6, // Soft purple ambient
      roughness: 0.1,
      metalness: 0.8,
      emissive: 0x8b5cf6,
      emissiveIntensity: 0.5
    });
    const beadGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const beads = [];

    for (let i = 0; i < beadsCount; i++) {
      const bead = new THREE.Mesh(beadGeo, beadMaterial);
      // Position randomly inside bottom cylinder/dome volume
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * (radius - 0.15);
      bead.position.set(
        Math.cos(angle) * r,
        -Math.random() * (halfLength + 0.3),
        Math.sin(angle) * r
      );
      bead.userData = {
        speed: 0.5 + Math.random(),
        offset: Math.random() * 100,
        radius: r,
        angle: angle
      };
      beadsGroup.add(bead);
      beads.push(bead);
    }
    bottomHalf.add(beadsGroup);

    // 8. Dynamic external floating medical particle system
    const particleCount = 45;
    const particlesGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const scaleFactors = new Float32Array(particleCount);
    const particleSpeeds = [];

    for (let i = 0; i < particleCount; i++) {
      // Cylinder/volume spread around capsule
      const r = 1.2 + Math.random() * 2.0;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 5;
      
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;

      scaleFactors[i] = 0.5 + Math.random() * 1.5;
      particleSpeeds.push({
        y: 0.01 + Math.random() * 0.02,
        wobble: 0.02 + Math.random() * 0.03,
        wobbleSpeed: 0.5 + Math.random() * 1.5,
        offset: Math.random() * 100
      });
    }

    particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Custom Canvas Shader or smooth point texture for premium cyber glows
    // Create a circular canvas texture for soft glowing particles
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 16;
    pCanvas.height = 16;
    const ctx = pCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.3, 'rgba(6, 182, 212, 0.8)'); // Cyan
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);
    
    const pTexture = new THREE.CanvasTexture(pCanvas);
    const particleMaterial = new THREE.PointsMaterial({
      size: 0.16,
      map: pTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.75
    });

    const particleSystem = new THREE.Points(particlesGeo, particleMaterial);
    scene.add(particleSystem);

    // 9. Soft floor shadow plane
    const shadowGeo = new THREE.PlaneGeometry(3.5, 3.5);
    // Shadow material with opacity mapping
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 64;
    shadowCanvas.height = 64;
    const sCtx = shadowCanvas.getContext('2d');
    const sGrad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    sGrad.addColorStop(0, 'rgba(8, 47, 73, 0.45)'); // deep slate medical shadow
    sGrad.addColorStop(0.5, 'rgba(8, 47, 73, 0.15)');
    sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 64, 64);

    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const shadowMaterial = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMaterial);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -2.5;
    scene.add(shadowMesh);

    // 10. Ambient & Immersive Lights
    // Dark mode ambient indigo light
    const ambientLight = new THREE.AmbientLight(0x4338ca, 0.6);
    scene.add(ambientLight);

    // Directional spotlight - cyber cyan light
    const spotlight = new THREE.SpotLight(0x06b6d4, 15);
    spotlight.position.set(4, 5, 4);
    spotlight.angle = Math.PI / 6;
    spotlight.penumbra = 0.8;
    spotlight.castShadow = true;
    spotlight.shadow.mapSize.width = 1024;
    spotlight.shadow.mapSize.height = 1024;
    spotlight.shadow.camera.near = 0.5;
    spotlight.shadow.camera.far = 15;
    spotlight.shadow.bias = -0.001;
    scene.add(spotlight);

    // Dynamic backlight - purple ambient glow
    const backLight = new THREE.DirectionalLight(0x8b5cf6, 6);
    backLight.position.set(-4, -2, -3);
    scene.add(backLight);

    // Ambient medical fill light
    const fillLight = new THREE.DirectionalLight(0xffffff, 1.5);
    fillLight.position.set(0, 2, 3);
    scene.add(fillLight);

    // 11. Mouse Movement and Parallax variables
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    
    const handleMouseMove = (event) => {
      // Calculate normalized device coordinates (-1 to 1)
      const rect = container.getBoundingClientRect();
      mouse.targetX = ((event.clientX - rect.left) / width) * 2 - 1;
      mouse.targetY = -((event.clientY - rect.top) / height) * 2 + 1;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Adaptive settings for responsive layouts
    let scaleMultiplier = 1.0;
    if (window.innerWidth < 768) {
      // Mobile adaptation: scale capsule, reduce particle count
      scaleMultiplier = 0.75;
      capsuleGroup.scale.set(0.75, 0.75, 0.75);
      shadowMesh.scale.set(0.75, 0.75, 0.75);
      renderer.shadowMap.enabled = false; // Turn off shadows on mobile for High FPS
    } else if (window.innerWidth < 1024) {
      // Tablet
      scaleMultiplier = 0.9;
      capsuleGroup.scale.set(0.9, 0.9, 0.9);
      shadowMesh.scale.set(0.9, 0.9, 0.9);
    }

    // 12. Main animation frame loop
    const clock = new THREE.Clock();
    let capsuleSplitOffset = 0.0;
    let targetSplitOffset = 0.0;

    const animate = () => {
      requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();
      
      // Interpolate mouse coordinates (smooth lag effect)
      mouse.x += (mouse.targetX - mouse.x) * 0.08;
      mouse.y += (mouse.targetY - mouse.y) * 0.08;

      // Capsule split/opening interpolation
      targetSplitOffset = hoverRef.current ? 0.65 : 0.0;
      capsuleSplitOffset += (targetSplitOffset - capsuleSplitOffset) * 0.12;

      // Animate capsule split positions
      topHalf.position.y = capsuleSplitOffset;
      bottomHalf.position.y = -capsuleSplitOffset;

      // Position inner core glowing mesh directly in the center gap
      coreMesh.position.y = Math.sin(elapsedTime * 2) * 0.12;
      coreMesh.scale.setScalar(0.9 + Math.sin(elapsedTime * 4) * 0.08 + capsuleSplitOffset * 0.6);
      coreLight.position.copy(coreMesh.position);
      coreLight.intensity = (2.0 + Math.sin(elapsedTime * 6) * 0.5) * (1.0 + capsuleSplitOffset * 1.5);

      // Idle breathing float and rotation
      const floatOffset = Math.sin(elapsedTime * 1.5) * 0.22;
      capsuleGroup.position.y = floatOffset;
      
      // Base 360 rotation + Mouse parallax
      capsuleGroup.rotation.y = elapsedTime * 0.25 + mouse.x * 0.45;
      capsuleGroup.rotation.x = mouse.y * 0.4;
      capsuleGroup.rotation.z = Math.sin(elapsedTime * 0.5) * 0.05 + mouse.x * 0.15;

      // Specular responsive lighting - spotlight tracks cursor slightly
      spotlight.position.x = 4 + mouse.x * 2.0;
      spotlight.position.y = 5 + mouse.y * 2.0;

      // Animate shadow opacity & scale based on float height
      const floatNormalized = (floatOffset + 0.22) / 0.44; // 0 to 1
      shadowMesh.scale.setScalar(scaleMultiplier * (1.1 - floatNormalized * 0.15 + capsuleSplitOffset * 0.2));
      shadowMaterial.opacity = 0.8 - floatNormalized * 0.25 - capsuleSplitOffset * 0.3;

      // Animate nanotech beads inside bottom glass cap
      beads.forEach((bead) => {
        const speed = bead.userData.speed;
        const offset = bead.userData.offset;
        const beadAngle = bead.userData.angle + elapsedTime * speed * 0.4;
        
        // Bob up and down and rotate around inside glass chamber
        bead.position.y = -halfLength / 2 - 0.15 + Math.sin(elapsedTime * speed + offset) * 0.2;
        bead.position.x = Math.cos(beadAngle) * bead.userData.radius;
        bead.position.z = Math.sin(beadAngle) * bead.userData.radius;
      });

      // Animate external medical floating particles
      const positionsArr = particlesGeo.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        const speedData = particleSpeeds[i];
        
        // Float upwards
        positionsArr[i * 3 + 1] += speedData.y;
        
        // Horizontal wave wobble
        positionsArr[i * 3] += Math.sin(elapsedTime * speedData.wobbleSpeed + speedData.offset) * 0.002;
        positionsArr[i * 3 + 2] += Math.cos(elapsedTime * speedData.wobbleSpeed + speedData.offset) * 0.002;

        // Reset particle if it floats too high
        if (positionsArr[i * 3 + 1] > 2.8) {
          positionsArr[i * 3 + 1] = -2.8;
          // Randomize horizontal location on reset
          const r = 1.2 + Math.random() * 2.0;
          const theta = Math.random() * Math.PI * 2;
          positionsArr[i * 3] = Math.cos(theta) * r;
          positionsArr[i * 3 + 2] = Math.sin(theta) * r;
        }
      }
      particlesGeo.attributes.position.needsUpdate = true;

      // Render scene
      renderer.render(scene, camera);
    };

    animate();

    // 13. Handle container resizing
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;

      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();

      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);

    // 14. Cleanup on unmount
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      container.removeChild(renderer.domElement);
      
      // Dispose Three.js objects to prevent memory leaks
      scene.clear();
      metallicMaterial.dispose();
      glassMaterial.dispose();
      coreMaterial.dispose();
      beadMaterial.dispose();
      particleMaterial.dispose();
      shadowMaterial.dispose();
      cylinderGeoTop.dispose();
      domeGeoTop.dispose();
      cylinderGeoBottom.dispose();
      domeGeoBottom.dispose();
      coreGeo.dispose();
      beadGeo.dispose();
      particlesGeo.dispose();
      shadowGeo.dispose();
      pTexture.dispose();
      shadowTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div 
      className="w-full h-full relative cursor-grab active:cursor-grabbing flex items-center justify-center"
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
    >
      <div 
        ref={mountRef} 
        className="w-full h-full absolute inset-0"
        style={{ touchAction: 'none' }}
      />
      
      {/* Background Holographic Glow Pulse behind canvas */}
      <div 
        className={`absolute w-72 h-72 rounded-full pointer-events-none transition-all duration-1000 blur-[80px] -z-10 ${
          isHovered 
            ? 'bg-teal-500/25 scale-125 shadow-[0_0_120px_rgba(20,184,166,0.3)]' 
            : 'bg-medical-500/15 scale-100 shadow-[0_0_80px_rgba(14,165,233,0.15)]'
        }`}
      />
    </div>
  );
}
