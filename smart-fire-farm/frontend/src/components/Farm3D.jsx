import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function Farm3D({ farmData }) {
  const containerRef = useRef(null);
  const cubesRef = useRef({});
  const fireParticlesRef = useRef({});
  const animationRef = useRef();

  useEffect(() => {
    if (!containerRef.current) return;

    // ===== SCENE =====
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a2a);
    scene.fog = new THREE.FogExp2(0x0a0a2a, 0.008);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(8, 6, 10);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerRef.current.appendChild(renderer.domElement);

    // ===== LIGHTS =====
    const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xfff5e6, 1.2);
    mainLight.position.set(8, 12, 5);
    mainLight.castShadow = true;
    mainLight.receiveShadow = true;
    mainLight.shadow.mapSize.width = 1024;
    mainLight.shadow.mapSize.height = 1024;
    scene.add(mainLight);

    const fillLight = new THREE.PointLight(0x4466cc, 0.4);
    fillLight.position.set(-3, 4, 4);
    scene.add(fillLight);

    const backLight = new THREE.PointLight(0xffaa66, 0.3);
    backLight.position.set(0, 3, -6);
    scene.add(backLight);

    // ===== GROUND =====
    const groundPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 22),
      new THREE.MeshStandardMaterial({ color: 0x3a6b2f, roughness: 0.8, metalness: 0.1 })
    );
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -0.6;
    groundPlane.receiveShadow = true;
    scene.add(groundPlane);

    // Grille
    const gridHelper = new THREE.GridHelper(25, 20, 0x6a9a5f, 0x4a7a3f);
    gridHelper.position.y = -0.5;
    scene.add(gridHelper);

    // ===== ARBRES DÉCORATIFS =====
    const treePositions = [
      [-5, -0.5, -4], [5, -0.5, -4], [-5, -0.5, 5], [5, -0.5, 5],
      [-6, -0.5, 0], [6, -0.5, 0], [0, -0.5, -5], [-3, -0.5, -5], [3, -0.5, -5]
    ];
    
    treePositions.forEach((pos) => {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.4, 0.8, 6),
        new THREE.MeshStandardMaterial({ color: 0x8B5A2B })
      );
      trunk.position.set(pos[0], pos[1] + 0.4, pos[2]);
      trunk.castShadow = true;
      scene.add(trunk);
      
      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(0.6, 0.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x4a9a3a })
      );
      foliage.position.set(pos[0], pos[1] + 0.9, pos[2]);
      foliage.castShadow = true;
      scene.add(foliage);
    });

    // ===== CRÉATION DES ZONES =====
    const zones = [
      { id: 'etable', name: '🐄 ÉTABLE', pos: { x: -3.5, y: 0, z: 0 }, defaultColor: '#4CAF50' },
      { id: 'grange1', name: '🌾 GRANGE 1', pos: { x: 0, y: 0, z: 3.5 }, defaultColor: '#4CAF50' },
      { id: 'grange2', name: '🚜 GRANGE 2', pos: { x: 3.5, y: 0, z: 0 }, defaultColor: '#4CAF50' }
    ];

    zones.forEach((zone) => {
      // Groupe pour la zone
      const group = new THREE.Group();
      
      // Mur
      const wallMaterial = new THREE.MeshStandardMaterial({
        color: zone.defaultColor,
        emissive: '#000000',
        emissiveIntensity: 0,
        metalness: 0.2,
        roughness: 0.5
      });
      
      const base = new THREE.Mesh(new THREE.BoxGeometry(2, 2.2, 2), wallMaterial);
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);
      
      // Toit
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.4, 0.9, 4),
        new THREE.MeshStandardMaterial({ color: 0xcc6644, roughness: 0.3 })
      );
      roof.position.y = 1.4;
      roof.castShadow = true;
      group.add(roof);
      
      // Fenêtre
      const windowMat = new THREE.MeshStandardMaterial({ color: 0xffaa66, emissive: 0x442200 });
      const windowGeo = new THREE.BoxGeometry(0.8, 0.8, 0.1);
      const window1 = new THREE.Mesh(windowGeo, windowMat);
      window1.position.set(0.8, 0.8, 1.01);
      group.add(window1);
      
      const window2 = new THREE.Mesh(windowGeo, windowMat);
      window2.position.set(-0.8, 0.8, 1.01);
      group.add(window2);
      
      // Porte
      const doorMat = new THREE.MeshStandardMaterial({ color: 0x8B5A2B });
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.1), doorMat);
      door.position.set(0, -0.2, 1.01);
      group.add(door);
      
      group.position.set(zone.pos.x, zone.pos.y, zone.pos.z);
      scene.add(group);
      
      // Texte du nom
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'Bold 28px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(zone.name, canvas.width / 2, canvas.height / 2);
      
      const texture = new THREE.CanvasTexture(canvas);
      const labelMat = new THREE.MeshBasicMaterial({ map: texture });
      const label = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.2), labelMat);
      label.position.set(zone.pos.x, zone.pos.y + 1.9, zone.pos.z);
      label.lookAt(camera.position);
      scene.add(label);
      
      cubesRef.current[zone.id] = { group, material: wallMaterial, label };
      
      // Système de particules pour incendie
      const particleCount = 200;
      const particlesGeometry = new THREE.BufferGeometry();
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        positions[i*3] = (Math.random() - 0.5) * 2;
        positions[i*3+1] = Math.random() * 2.5;
        positions[i*3+2] = (Math.random() - 0.5) * 2;
      }
      particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      
      const particleMaterial = new THREE.PointsMaterial({
        color: 0xff4400,
        size: 0.08,
        transparent: true,
        opacity: 0.8
      });
      
      const particleSystem = new THREE.Points(particlesGeometry, particleMaterial);
      particleSystem.position.set(zone.pos.x, zone.pos.y + 1.2, zone.pos.z);
      particleSystem.visible = false;
      scene.add(particleSystem);
      
      fireParticlesRef.current[zone.id] = particleSystem;
    });

    // ===== CONTROLES CAMERA =====
    let isDragging = false;
    let lastX = 0, lastY = 0;
    let theta = Math.PI / 4;
    let phi = Math.PI / 4;
    let radius = 12;

    const updateCamera = () => {
      camera.position.x = radius * Math.sin(theta) * Math.cos(phi);
      camera.position.z = radius * Math.sin(theta) * Math.sin(phi);
      camera.position.y = radius * Math.cos(theta);
      camera.lookAt(0, 0, 0);
      
      // Mettre à jour les labels pour toujours faire face à la caméra
      Object.values(cubesRef.current).forEach(({ label }) => {
        if (label) label.lookAt(camera.position);
      });
    };
    updateCamera();

    const onMouseDown = (e) => { isDragging = true; lastX = e.clientX; lastY = e.clientY; };
    const onMouseMove = (e) => {
      if (!isDragging) return;
      theta += (e.clientX - lastX) * 0.008;
      phi += (e.clientY - lastY) * 0.008;
      phi = Math.max(0.2, Math.min(Math.PI - 0.2, phi));
      updateCamera();
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMouseUp = () => { isDragging = false; };
    const onWheel = (e) => {
      radius += e.deltaY * 0.008;
      radius = Math.max(5, Math.min(18, radius));
      updateCamera();
    };

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel);

    // ===== ANIMATION =====
    let time = 0;
    const animate = () => {
      animationRef.current = requestAnimationFrame(animate);
      time += 0.016;
      
      // Mise à jour des couleurs et particules
      if (farmData && farmData.zones) {
        Object.entries(cubesRef.current).forEach(([zoneId, { material }]) => {
          const zoneData = farmData.zones[zoneId];
          if (zoneData) {
            const status = zoneData.status;
            const riskScore = zoneData.riskScore || 0;
            const isFire = status === "INCENDIE" || riskScore >= 8;
            
            // Couleur en fonction du risque
            let color;
            if (isFire) {
              color = '#FF0000';
            } else if (riskScore >= 6) {
              color = '#FF6600';
            } else if (riskScore >= 4) {
              color = '#FFCC00';
            } else if (riskScore >= 2) {
              color = '#44AAFF';
            } else {
              color = '#4CAF50';
            }
            
            material.color.setHex(parseInt(color.slice(1), 16));
            
            // Effet clignotant pour incendie
            if (isFire) {
              const intensity = Math.sin(time * 12) * 0.4 + 0.5;
              material.emissiveIntensity = intensity;
              material.emissive.setHex(0xFF3300);
            } else {
              material.emissiveIntensity = 0.1;
              material.emissive.setHex(0x000000);
            }
            
            // Activer/désactiver les particules
            const particles = fireParticlesRef.current[zoneId];
            if (particles) {
              particles.visible = isFire;
              if (isFire) {
                // Animer les particules
                const positions = particles.geometry.attributes.position.array;
                for (let i = 0; i < 200; i++) {
                  positions[i*3+1] += 0.02;
                  if (positions[i*3+1] > 2.5) {
                    positions[i*3+1] = 0;
                    positions[i*3] = (Math.random() - 0.5) * 2;
                    positions[i*3+2] = (Math.random() - 0.5) * 2;
                  }
                }
                particles.geometry.attributes.position.needsUpdate = true;
                
                // Faire clignoter les particules
                const opacity = Math.sin(time * 20) * 0.3 + 0.6;
                particles.material.opacity = opacity;
              }
            }
          }
        });
      }
      
      renderer.render(scene, camera);
    };
    
    animate();

    // ===== RESIZE =====
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // ===== CLEANUP =====
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      renderer.dispose();
      if (containerRef.current && renderer.domElement.parentNode === containerRef.current) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} style={{ width: '100%', height: '100%', cursor: 'grab', position: 'absolute', top: 0, left: 0 }} />;
}