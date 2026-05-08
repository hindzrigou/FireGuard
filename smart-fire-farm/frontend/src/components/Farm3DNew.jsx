import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer';

export default function Farm3DNew({ farmData }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const labelRendererRef = useRef(null);
  const controlsRef = useRef(null);
  const cubesRef = useRef({});
  const particlesRef = useRef({});
  const animationRef = useRef();

  useEffect(() => {
    if (!containerRef.current) return;

    // ===== SCENE =====
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050b1a);
    scene.fog = new THREE.FogExp2(0x050b1a, 0.008);
    sceneRef.current = scene;

    // ===== CAMERA =====
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    camera.position.set(8, 6, 10);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // ===== RENDERERS =====
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Label renderer for text
    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0px';
    labelRenderer.domElement.style.left = '0px';
    labelRenderer.domElement.style.pointerEvents = 'none';
    containerRef.current.appendChild(labelRenderer.domElement);
    labelRendererRef.current = labelRenderer;

    // ===== CONTROLS =====
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.maxPolarAngle = Math.PI / 2.2;
    controlsRef.current = controls;

    // ===== LIGHTS =====
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
    scene.add(ambientLight);
    
    // Main directional light
    const mainLight = new THREE.DirectionalLight(0xfff5e6, 1.2);
    mainLight.position.set(5, 10, 7);
    mainLight.castShadow = true;
    mainLight.receiveShadow = true;
    mainLight.shadow.mapSize.width = 1024;
    mainLight.shadow.mapSize.height = 1024;
    scene.add(mainLight);
    
    // Fill light
    const fillLight = new THREE.PointLight(0x4466cc, 0.4);
    fillLight.position.set(-3, 4, 4);
    scene.add(fillLight);
    
    // Back rim light
    const rimLight = new THREE.PointLight(0xffaa66, 0.5);
    rimLight.position.set(0, 3, -6);
    scene.add(rimLight);
    
    // Ground light
    const groundLight = new THREE.PointLight(0x44aa66, 0.3);
    groundLight.position.set(0, -1, 0);
    scene.add(groundLight);

    // ===== GROUND =====
    const groundPlane = new THREE.Mesh(
      new THREE.CircleGeometry(15, 32),
      new THREE.MeshStandardMaterial({ color: 0x1a3a1a, roughness: 0.8, metalness: 0.1 })
    );
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -0.6;
    groundPlane.receiveShadow = true;
    scene.add(groundPlane);

    // Grid helper
    const gridHelper = new THREE.GridHelper(30, 20, 0x44aa44, 0x228822);
    gridHelper.position.y = -0.5;
    scene.add(gridHelper);

    // ===== DECORATIONS =====
    // Trees around the farm
    const treePositions = [
      [-5, -0.5, -4], [5, -0.5, -4], [-5, -0.5, 5], [5, -0.5, 5],
      [-6, -0.5, 0], [6, -0.5, 0], [0, -0.5, -5], [-3, -0.5, -5], [3, -0.5, -5],
      [-4, -0.5, -3], [4, -0.5, -3], [-4, -0.5, 4], [4, -0.5, 4]
    ];
    
    treePositions.forEach((pos) => {
      const group = new THREE.Group();
      
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.45, 0.8, 6),
        new THREE.MeshStandardMaterial({ color: 0x8B5A2B, roughness: 0.7 })
      );
      trunk.position.y = 0.4;
      trunk.castShadow = true;
      group.add(trunk);
      
      const foliage1 = new THREE.Mesh(
        new THREE.ConeGeometry(0.6, 0.7, 8),
        new THREE.MeshStandardMaterial({ color: 0x3a8c3a, roughness: 0.5 })
      );
      foliage1.position.y = 0.9;
      foliage1.castShadow = true;
      group.add(foliage1);
      
      const foliage2 = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 0.6, 8),
        new THREE.MeshStandardMaterial({ color: 0x4a9c4a, roughness: 0.5 })
      );
      foliage2.position.y = 1.4;
      foliage2.castShadow = true;
      group.add(foliage2);
      
      group.position.set(pos[0], pos[1], pos[2]);
      scene.add(group);
    });

    // Floating particles (fireflies)
    const particleCount = 300;
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i*3] = (Math.random() - 0.5) * 20;
      particlePositions[i*3+1] = Math.random() * 3;
      particlePositions[i*3+2] = (Math.random() - 0.5) * 20;
    }
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: 0xffaa44,
      size: 0.05,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // ===== ZONES =====
    const zones = [
      { id: 'etable', name: '🐄 ÉTABLE', pos: { x: -3.5, y: 0, z: -2 }, color: '#4CAF50' },
      { id: 'grange1', name: '🌾 GRANGE 1', pos: { x: 0, y: 0, z: 3 }, color: '#4CAF50' },
      { id: 'grange2', name: '🚜 GRANGE 2', pos: { x: 3.5, y: 0, z: -1 }, color: '#4CAF50' }
    ];

    zones.forEach((zone) => {
      const group = new THREE.Group();
      
      // Base building
      const wallMaterial = new THREE.MeshStandardMaterial({
        color: zone.color,
        emissive: '#000000',
        emissiveIntensity: 0,
        metalness: 0.2,
        roughness: 0.5
      });
      
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.2), wallMaterial);
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);
      
      // Roof
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.5, 1, 4),
        new THREE.MeshStandardMaterial({ color: 0xcc6644, roughness: 0.3, metalness: 0.1 })
      );
      roof.position.y = 1.5;
      roof.castShadow = true;
      group.add(roof);
      
      // Windows
      const windowMat = new THREE.MeshStandardMaterial({ color: 0xffaa66, emissive: 0x442200 });
      const windowGeo = new THREE.BoxGeometry(0.7, 0.7, 0.1);
      
      const window1 = new THREE.Mesh(windowGeo, windowMat);
      window1.position.set(0.8, 0.6, 1.11);
      group.add(window1);
      
      const window2 = new THREE.Mesh(windowGeo, windowMat);
      window2.position.set(-0.8, 0.6, 1.11);
      group.add(window2);
      
      // Door
      const doorMat = new THREE.MeshStandardMaterial({ color: 0x8B5A2B });
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.3, 0.1), doorMat);
      door.position.set(0, -0.2, 1.11);
      group.add(door);
      
      group.position.set(zone.pos.x, zone.pos.y + 0.2, zone.pos.z);
      scene.add(group);
      
      // Label
      const div = document.createElement('div');
      div.textContent = zone.name;
      div.style.color = '#fff';
      div.style.fontSize = '14px';
      div.style.fontWeight = 'bold';
      div.style.textShadow = '1px 1px 2px black';
      div.style.background = 'rgba(0,0,0,0.6)';
      div.style.padding = '4px 8px';
      div.style.borderRadius = '20px';
      div.style.border = `1px solid ${zone.color}`;
      div.style.whiteSpace = 'nowrap';
      
      const label = new CSS2DObject(div);
      label.position.set(zone.pos.x, zone.pos.y + 2.2, zone.pos.z);
      scene.add(label);
      
      cubesRef.current[zone.id] = { group, material: wallMaterial, label };
      
      // Fire particle system
      const fireParticleCount = 150;
      const fireGeometry = new THREE.BufferGeometry();
      const firePositions = new Float32Array(fireParticleCount * 3);
      for (let i = 0; i < fireParticleCount; i++) {
        firePositions[i*3] = (Math.random() - 0.5) * 1.5;
        firePositions[i*3+1] = Math.random() * 2.5;
        firePositions[i*3+2] = (Math.random() - 0.5) * 1.5;
      }
      fireGeometry.setAttribute('position', new THREE.BufferAttribute(firePositions, 3));
      const fireMaterial = new THREE.PointsMaterial({
        color: 0xff4400,
        size: 0.08,
        transparent: true,
        blending: THREE.AdditiveBlending
      });
      const fireParticles = new THREE.Points(fireGeometry, fireMaterial);
      fireParticles.position.set(zone.pos.x, zone.pos.y + 1, zone.pos.z);
      fireParticles.visible = false;
      scene.add(fireParticles);
      
      particlesRef.current[zone.id] = fireParticles;
    });

    // ===== ANIMATION LOOP =====
    let time = 0;
    const animate = () => {
      animationRef.current = requestAnimationFrame(animate);
      time += 0.016;
      
      // Update controls
      if (controlsRef.current) controlsRef.current.update();
      
      // Animate floating particles
      const positions = particles.geometry.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        positions[i*3+1] += 0.003;
        if (positions[i*3+1] > 3) {
          positions[i*3+1] = 0;
          positions[i*3] = (Math.random() - 0.5) * 20;
          positions[i*3+2] = (Math.random() - 0.5) * 20;
        }
      }
      particles.geometry.attributes.position.needsUpdate = true;
      
      // Update colors based on farmData
      if (farmData && farmData.zones) {
        Object.entries(cubesRef.current).forEach(([zoneId, { material, label }]) => {
          const zoneData = farmData.zones[zoneId];
          if (zoneData) {
            const status = zoneData.status;
            const riskScore = zoneData.riskScore || 0;
            const isFire = status === "INCENDIE" || riskScore >= 8;
            
            let color;
            if (isFire) color = '#FF0000';
            else if (riskScore >= 6) color = '#FF6600';
            else if (riskScore >= 4) color = '#FFCC00';
            else if (riskScore >= 2) color = '#44AAFF';
            else color = '#4CAF50';
            
            material.color.setHex(parseInt(color.slice(1), 16));
            
            if (isFire) {
              const intensity = Math.sin(time * 15) * 0.4 + 0.5;
              material.emissiveIntensity = intensity;
              material.emissive.setHex(0xFF3300);
              
              // Show fire particles
              const fireParticles = particlesRef.current[zoneId];
              if (fireParticles) {
                fireParticles.visible = true;
                const firePositions = fireParticles.geometry.attributes.position.array;
                for (let i = 0; i < 150; i++) {
                  firePositions[i*3+1] += 0.05;
                  if (firePositions[i*3+1] > 2.5) {
                    firePositions[i*3+1] = 0;
                    firePositions[i*3] = (Math.random() - 0.5) * 1.5;
                    firePositions[i*3+2] = (Math.random() - 0.5) * 1.5;
                  }
                }
                fireParticles.geometry.attributes.position.needsUpdate = true;
                fireParticles.material.opacity = Math.sin(time * 20) * 0.3 + 0.5;
              }
              
              // Update label border
              if (label && label.element) {
                label.element.style.borderColor = '#FF0000';
                label.element.style.background = 'rgba(255,0,0,0.6)';
              }
            } else {
              material.emissiveIntensity = 0;
              if (particlesRef.current[zoneId]) {
                particlesRef.current[zoneId].visible = false;
              }
              if (label && label.element) {
                label.element.style.borderColor = color;
                label.element.style.background = 'rgba(0,0,0,0.6)';
              }
            }
          }
        });
      }
      
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };
    
    animate();

    // ===== RESIZE HANDLER =====
    const handleResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      labelRenderer.setSize(width, height);
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();

    // ===== CLEANUP =====
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (rendererRef.current) rendererRef.current.dispose();
      if (containerRef.current && rendererRef.current?.domElement) {
        containerRef.current.removeChild(rendererRef.current.domElement);
      }
      if (containerRef.current && labelRendererRef.current?.domElement) {
        containerRef.current.removeChild(labelRendererRef.current.domElement);
      }
    };
  }, [farmData]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%', borderRadius: '15px', overflow: 'hidden' }} />;
}