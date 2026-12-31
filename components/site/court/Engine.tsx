'use client';

import { useEffect } from 'react';
import { startEngravings } from '../EngravingsStart';
import { listenForSubscribers } from '../listen-for-subscribers.js';
import { boot } from './boot.js';

export default function Engine() {
  useEffect(() => {
    boot().catch((error) => console.error(error));
    const stop = [listenForSubscribers(), startEngravings()];
    return () => stop.forEach((end) => end());
  }, []);
  return null;
}
