import React from 'react';
import { Mail } from 'lucide-react';
import { enlaceCorreoComercial } from '../lib/correoComercial';

export default function EnlaceCorreoComercial({ correo, className, size = 16 }) {
  const href = enlaceCorreoComercial(correo);
  if (!href) return null;
  return <a className={className} href={href}>
    <Mail size={size} aria-hidden="true" /> Correo electrónico
  </a>;
}
