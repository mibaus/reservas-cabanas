# Calcular Pagos - App de Reservas de Cabañas

Una aplicación móvil para calcular pagos de reservas de cabañas en pesos argentinos (ARS). Desarrollada con React Native y Expo.

## Características

- **Cálculo rápido**: Ingresa precio por noche y cantidad de noches
- **Descuentos**: Opciones de 0%, 10% y 15%
- **Plan de pagos dividido**:
  - Seña: 20% (dentro de 72 horas)
  - Segundo pago: 30% (septiembre-noviembre)
  - Saldo final: 50% (al llegar en efectivo)
- **Funcionalidades**:
  - Copiar montos al portapapeles
  - Compartir resumen por WhatsApp/email
  - Tema oscuro/claro automático
  - Funciona completamente offline

## Instalación

1. Clona el repositorio
2. Instala dependencias: `npm install`
3. Ejecuta en Expo: `npm start`

## Uso

1. Ingresa el precio por noche en ARS
2. Especifica la cantidad de noches
3. Selecciona un descuento si aplica
4. Presiona "Calcular" para ver el resumen de pagos

## Tecnologías

- React Native
- Expo
- AsyncStorage (para preferencias)
- Expo Clipboard y Share

## Despliegue

La app está configurada para Expo Application Services (EAS) y puede desplegarse en iOS y Android.