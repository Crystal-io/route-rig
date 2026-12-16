import React from 'react';
import { Image, ImageSourcePropType, Text, useWindowDimensions } from 'react-native';
import { ACTIVITY_META } from '../utils/dayState';

// Drawn icons for activities that no single emoji shows clearly.
// Sources: assets/icons/*.svg (24×20 at 1x)
const IMAGES: Record<string, ImageSourcePropType> = {
  load: require('../../assets/icons/load.png'),
  unload: require('../../assets/icons/unload.png'),
};

interface Props {
  act: string;
  /** Font size of the emoji; drawn icons are scaled to look equally large */
  size: number;
}

export default function ActivityIcon({ act, size }: Props) {
  const { fontScale } = useWindowDimensions();
  const image = IMAGES[act];
  if (image) {
    // Follow the system font size, like the emoji next to it
    const height = size * 1.3 * fontScale;
    return <Image source={image} style={{ width: height * 1.2, height }} />;
  }
  return <Text style={{ fontSize: size }}>{ACTIVITY_META[act]?.icon}</Text>;
}
