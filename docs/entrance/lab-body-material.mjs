// For the homepage's Three.js r160. Register before loading the GLB:
// loader.register(labBodyMaterial(THREE))
export function labBodyMaterial(THREE) {
  return parser => ({
    name: 'LAB_body_material_animation',
    async afterRoot(gltf) {
      for (const [index, animation] of (parser.json.animations || []).entries()) {
        const clip = gltf.animations[index]
        for (const channel of animation.channels) {
          const pointer = channel.target.extensions?.KHR_animation_pointer?.pointer
          const match = pointer?.match(/^\/materials\/(\d+)\/pbrMetallicRoughness\/baseColorFactor$/)
          if (!match) continue
          const sampler = animation.samplers[channel.sampler]
          const [times, colours] = await Promise.all(
            [sampler.input, sampler.output].map(i => parser.getDependency('accessor', i))
          )
          gltf.scene.traverse(mesh => {
            if (!mesh.isMesh || parser.associations.get(mesh.material)?.materials !== Number(match[1])) return
            const rgb = [], alpha = []
            for (let i = 0; i < colours.count; i++) {
              rgb.push(colours.getX(i), colours.getY(i), colours.getZ(i))
              alpha.push(colours.getW(i))
            }
            mesh.material.depthWrite = false
            clip.tracks.push(
              new THREE.ColorKeyframeTrack(mesh.uuid + '.material.color', times.array, rgb),
              new THREE.NumberKeyframeTrack(mesh.uuid + '.material.opacity', times.array, alpha)
            )
          })
        }
      }
    }
  })
}
