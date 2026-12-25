/* A finished burger as a studio card: the recipe's own 3D ingredients, standing on y = 0 */
import * as THREE from 'three';
import { BurgerStack } from '@/engine/three/stack3d';
export async function burgerProduct(build, scale = build.small?.scale || 1) {
  const group = new THREE.Group(),
    food = new THREE.Group();
  group.add(food);
  food.scale.setScalar(scale);
  const stack = new BurgerStack(food, {});
  await stack.set(build, { animate: false });
  stack.apply();
  return { group, stack, food, tall: stack.height * scale, wide: 2.75 * scale, loose: null };
}
