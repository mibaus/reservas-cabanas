import React, { useState, useEffect } from 'react';
import { 
  SafeAreaView, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Share,
  Platform,
  LogBox,
  Appearance,
  Keyboard
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';

// Ignorar todas las advertencias
LogBox.ignoreAllLogs();

// Sistema de colores para modo claro/oscuro
const lightTheme = {
  background: '#f6f7fb',
  surface: '#ffffff',
  primary: '#3b82f6',
  text: '#111827',
  textSecondary: '#6b7280',
  border: '#e5e7eb',
  inputBackground: '#ffffff',
  shadow: '#000',
  success: '#16a34a',
  warning: '#f59e0b',
  error: '#dc2626',
  info: '#2563eb'
};

const darkTheme = {
  background: '#0f172a',
  surface: '#1e293b',
  primary: '#60a5fa',
  text: '#f8fafc',
  textSecondary: '#94a3b8',
  border: '#334155',
  inputBackground: '#334155',
  shadow: '#000',
  success: '#22c55e',
  warning: '#fbbf24',
  error: '#ef4444',
  info: '#3b82f6'
};

// Utilidades de formato
const formatARS = (valueInCents) => {
  const formatter = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return formatter.format((valueInCents || 0) / 100);
};

// Parseo robusto para aceptar "." y "," con formato argentino
// Retorna un entero en centavos
const parseToCents = (raw) => {
  if (!raw) return 0;
  const s = String(raw).trim().replace(/[^0-9.,]/g, '');
  if (!s) return 0;

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');

  let normalized = s;
  if (hasComma && hasDot) {
    // Asumir formato argentino: puntos como miles, coma como decimal
    normalized = s.replace(/\./g, '').replace(',', '.');
  } else if (hasComma && !hasDot) {
    // Solo coma -> decimal
    normalized = s.replace(',', '.');
  } else {
    // Solo punto o solo dígitos -> dejar como está
    normalized = s;
  }

  const num = Number.parseFloat(normalized);
  if (Number.isNaN(num)) return 0;
  // Redondeo exacto a centavos mediante enteros
  return Math.round(num * 100);
};

// Componente para manejar errores globales
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Error en la aplicación:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#fff' }}>
          <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#000' }}>Algo salió mal</Text>
          <Text style={{ textAlign: 'center', marginBottom: 20, color: '#333' }}>La aplicación encontró un problema. Por favor, intenta de nuevo.</Text>
          <TouchableOpacity 
            onPress={() => this.setState({ hasError: false })}
            style={{ backgroundColor: '#2196F3', padding: 10, borderRadius: 5 }}
          >
            <Text style={{ color: 'white' }}>Intentar de nuevo</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  const [pricePerNight, setPricePerNight] = useState('');
  const [numberOfNights, setNumberOfNights] = useState('');
  const [discount, setDiscount] = useState(0); // 0, 0.10, 0.15
  const [computed, setComputed] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [themePreference, setThemePreference] = useState('auto'); // 'auto', 'light', 'dark'

  const theme = isDarkMode ? darkTheme : lightTheme;

  // Cargar preferencia de tema guardada
  useEffect(() => {
    loadThemePreference();
  }, []);

  // Escuchar cambios del tema del sistema
  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      if (themePreference === 'auto') {
        setIsDarkMode(colorScheme === 'dark');
      }
    });

    return () => subscription?.remove();
  }, [themePreference]);

  // Recalcular automáticamente cuando cambia el descuento si ya hay un cálculo previo
  useEffect(() => {
    if (computed && canCalculate) {
      onCalculate();
    }
  }, [discount]);

  const loadThemePreference = async () => {
    try {
      const savedPreference = await AsyncStorage.getItem('themePreference');
      if (savedPreference) {
        setThemePreference(savedPreference);
        if (savedPreference === 'auto') {
          const systemTheme = Appearance.getColorScheme();
          setIsDarkMode(systemTheme === 'dark');
        } else {
          setIsDarkMode(savedPreference === 'dark');
        }
      } else {
        // Por defecto usar tema automático
        const systemTheme = Appearance.getColorScheme();
        setIsDarkMode(systemTheme === 'dark');
      }
    } catch (error) {
      console.error('Error loading theme preference:', error);
    }
  };

  const saveThemePreference = async (preference) => {
    try {
      await AsyncStorage.setItem('themePreference', preference);
    } catch (error) {
      console.error('Error saving theme preference:', error);
    }
  };

  const toggleTheme = () => {
    let newPreference;
    if (themePreference === 'auto') {
      newPreference = isDarkMode ? 'light' : 'dark';
    } else if (themePreference === 'light') {
      newPreference = 'dark';
    } else {
      newPreference = 'auto';
    }
    
    setThemePreference(newPreference);
    saveThemePreference(newPreference);
    
    if (newPreference === 'auto') {
      const systemTheme = Appearance.getColorScheme();
      setIsDarkMode(systemTheme === 'dark');
    } else {
      setIsDarkMode(newPreference === 'dark');
    }
  };

  const getThemeIcon = () => {
    if (themePreference === 'auto') {
      return '🌓';
    } else if (themePreference === 'light') {
      return '☀️';
    } else {
      return '🌙';
    }
  };

  const discountOptions = [
    { label: 'Sin desc.', value: 0 },
    { label: '10%', value: 0.1 },
    { label: '15%', value: 0.15 },
  ];

  const canCalculate = parseToCents(pricePerNight) > 0 && parseInt(numberOfNights) > 0;

  const onCalculate = () => {
    // Ocultar el teclado al calcular
    Keyboard.dismiss();
    
    try {
      const pricePerNightCents = parseToCents(pricePerNight);
      const nights = parseInt(numberOfNights);
      
      if (pricePerNightCents <= 0 || nights <= 0) {
        setComputed(null);
        return;
      }

      const totalCents = pricePerNightCents * nights;
      const totalWithDiscount = Math.round(totalCents * (1 - discount));
      const sena = Math.round(totalWithDiscount * 0.2);
      const segundo = Math.round(totalWithDiscount * 0.3);
      const saldo = totalWithDiscount - sena - segundo; // garantiza suma exacta

      setComputed({
        totalOriginal: totalCents,
        totalWithDiscount,
        sena,
        segundo,
        saldo,
        nights,
        pricePerNightCents
      });
    } catch (error) {
      console.error("Error al calcular:", error);
      setFeedbackMessage("Error al calcular");
    }
  };

  const onClear = () => {
    setPricePerNight('');
    setNumberOfNights('');
    setDiscount(0);
    setComputed(null);
  };

  const getSummaryText = () => {
    if (!computed) return '';
    
    // Formatear valores sin símbolo de moneda para la plantilla
    const formatValue = (valueInCents) => {
      const numericValue = valueInCents / 100;
      return `$${numericValue.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };
    
    // Construir la sección del total con o sin descuento
    let totalSection = '';
    if (discount === 0) {
      totalSection = `✅ *Total ${formatValue(computed.totalOriginal)}*`;
    } else {
      totalSection = `✅ *Total ${formatValue(computed.totalOriginal)}*
*Descuento ${discount * 100}%: -${formatValue(computed.totalOriginal - computed.totalWithDiscount)}*
*Total final: ${formatValue(computed.totalWithDiscount)}*`;
    }
    
    return `🏖️ Su Presupuesto 

✅ Precio por noche ${formatValue(computed.pricePerNightCents)}
X ${computed.nights} noche${computed.nights > 1 ? 's' : ''}

${totalSection}

📍1° pago 20% dentro de las 72hs de confirmar su reserva

*${formatValue(computed.sena)}*

📍2° pago 30% (Septiembre - Octubre - Noviembre) 1 solo pago 

*${formatValue(computed.segundo)}*

📍3° pago 50%. Al llegar en efectivo 

*${formatValue(computed.saldo)}*

(Por mail enviamos la confirmación de la reserva junto a la factura correspondiente)`;
  };

  const onCopyToClipboard = async (value, label) => {
    try {
      const numericValue = value / 100;
      const textToCopy = `$${numericValue.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      await Clipboard.setStringAsync(textToCopy);
      setFeedbackMessage(`¡${label} copiado!`);
      
      // Limpiar el mensaje después de 2 segundos
      setTimeout(() => {
        setFeedbackMessage('');
      }, 2000);
    } catch (error) {
      console.error("Error al copiar:", error);
      setFeedbackMessage("Error al copiar");
    }
  };

  const onShare = async (value, label) => {
    try {
      if (value) {
        // Compartir un valor específico
        const numericValue = value / 100;
        const textToShare = `$${numericValue.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        await Share.share({ message: textToShare });
        setFeedbackMessage(`¡${label} compartido!`);
      } else {
        // Compartir todo el resumen
        await Share.share({ message: getSummaryText() });
        setFeedbackMessage("Resumen compartido");
      }
      
      // Limpiar el mensaje después de 2 segundos
      setTimeout(() => {
        setFeedbackMessage('');
      }, 2000);
    } catch (error) {
      console.error("Error al compartir:", error);
      setFeedbackMessage("Error al compartir");
    }
  };

  return (
    <ErrorBoundary>
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <StatusBar style={isDarkMode ? 'light' : 'dark'} />
        <ScrollView 
          style={styles.container} 
          contentContainerStyle={styles.contentContainer} 
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.headerRow, { backgroundColor: theme.background }]}>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>Calcular pagos</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Cálculo rápido • Offline</Text>
            </View>
            <TouchableOpacity
              style={[styles.themeToggle, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={toggleTheme}
            >
              <Text style={styles.themeIcon}>{getThemeIcon()}</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <Text style={[styles.label, { color: theme.text }]}>Precio por noche (ARS)</Text>
            <TextInput
              style={[styles.input, { 
                backgroundColor: theme.inputBackground, 
                borderColor: theme.border, 
                color: theme.text 
              }]}
              inputMode="decimal"
              keyboardType={Platform.select({ ios: 'numbers-and-punctuation', android: 'decimal-pad' })}
              value={pricePerNight}
              onChangeText={(t) => {
                // Permitir solo números, puntos y comas
                const cleaned = t.replace(/[^0-9.,]/g, '');
                setPricePerNight(cleaned);
              }}
            />
            
            <Text style={[styles.label, { color: theme.text }]}>Cantidad de noches</Text>
            <TextInput
              style={[styles.input, { 
                backgroundColor: theme.inputBackground, 
                borderColor: theme.border, 
                color: theme.text 
              }]}
              inputMode="numeric"
              keyboardType="number-pad"
              value={numberOfNights}
              onChangeText={(t) => {
                // Permitir solo números enteros
                const cleaned = t.replace(/[^0-9]/g, '');
                setNumberOfNights(cleaned);
              }}
            />
            
            <View style={styles.discountRow}>
              {discountOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.discountBtn,
                    { 
                      backgroundColor: discount === option.value ? theme.primary : theme.surface,
                      borderColor: theme.border 
                    }
                  ]}
                  onPress={() => setDiscount(option.value)}
                >
                  <Text
                    style={[
                      styles.discountText,
                      { 
                        color: discount === option.value ? '#ffffff' : theme.text 
                      }
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[
                  styles.btn,
                  { 
                    backgroundColor: canCalculate ? theme.primary : theme.border,
                    opacity: canCalculate ? 1 : 0.6 
                  }
                ]}
                onPress={onCalculate}
                disabled={!canCalculate}
              >
                <Text style={[styles.btnPrimaryText, { color: '#ffffff' }]}>Calcular</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 }]}
                onPress={onClear}
              >
                <Text style={[styles.btnSecondaryText, { color: theme.text }]}>Limpiar</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          {computed && (
            <View style={styles.resultsWrapper}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Resumen</Text>

              <View style={[styles.resultCard, { backgroundColor: theme.surface, borderLeftColor: theme.warning }]}>
                <View style={styles.resultRow}>
                  <Text style={[styles.resultLabel, { color: theme.textSecondary }]}>
                    {formatARS(computed.pricePerNightCents)} × {computed.nights} noche{computed.nights > 1 ? 's' : ''}
                  </Text>
                  {discount === 0 && (
                    <TouchableOpacity
                      style={[styles.copyButton, { backgroundColor: theme.background }]}
                      onPress={() => onCopyToClipboard(computed.totalOriginal, 'Total')}
                    >
                      <Text style={styles.copyIcon}>📋</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={[styles.resultValue, { color: theme.text }]}>Total: {formatARS(computed.totalOriginal)}</Text>
              </View>

              {discount > 0 && (
                <View style={[styles.resultCard, { backgroundColor: theme.surface, borderLeftColor: theme.textSecondary }]}>
                  <View style={styles.resultRow}>
                    <Text style={[styles.resultLabel, { color: theme.textSecondary }]}>
                      Total con descuento ({discount * 100}%)
                    </Text>
                    <TouchableOpacity
                      style={[styles.copyButton, { backgroundColor: theme.background }]}
                      onPress={() => onCopyToClipboard(computed.totalWithDiscount, 'Total con descuento')}
                    >
                      <Text style={styles.copyIcon}>📋</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.resultValue, { color: theme.text }]}>{formatARS(computed.totalWithDiscount)}</Text>
                </View>
              )}

              <View style={[styles.resultCard, { backgroundColor: theme.surface, borderLeftColor: theme.success }]}>
                <View style={styles.resultRow}>
                  <Text style={[styles.resultLabel, { color: theme.success }]}>Seña (20%)</Text>
                  <TouchableOpacity
                    style={[styles.copyButton, { backgroundColor: isDarkMode ? '#16a34a20' : '#dcfce7' }]}
                    onPress={() => onCopyToClipboard(computed.sena, 'Seña')}
                  >
                    <Text style={styles.copyIcon}>📋</Text>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.resultValue, { color: theme.success }]}>{formatARS(computed.sena)}</Text>
              </View>
              <View style={[styles.resultCard, { backgroundColor: theme.surface, borderLeftColor: theme.info }]}>
                <View style={styles.resultRow}>
                  <Text style={[styles.resultLabel, { color: theme.info }]}>Segundo pago (30%)</Text>
                  <TouchableOpacity
                    style={[styles.copyButton, { backgroundColor: isDarkMode ? '#3b82f620' : '#dbeafe' }]}
                    onPress={() => onCopyToClipboard(computed.segundo, 'Segundo pago')}
                  >
                    <Text style={styles.copyIcon}>📋</Text>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.resultValue, { color: theme.info }]}>{formatARS(computed.segundo)}</Text>
              </View>
              <View style={[styles.resultCard, { backgroundColor: theme.surface, borderLeftColor: theme.error }]}>
                <View style={styles.resultRow}>
                  <Text style={[styles.resultLabel, { color: theme.error }]}>Saldo final (50%)</Text>
                  <TouchableOpacity
                    style={[styles.copyButton, { backgroundColor: isDarkMode ? '#ef444420' : '#fee2e2' }]}
                    onPress={() => onCopyToClipboard(computed.saldo, 'Saldo final')}
                  >
                    <Text style={styles.copyIcon}>📋</Text>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.resultValue, { color: theme.error }]}>{formatARS(computed.saldo)}</Text>
              </View>

              <View style={styles.shareRow}>
                <TouchableOpacity onPress={() => onShare()} style={[styles.btn, { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 }]}> 
                  <Text style={[styles.btnLightText, { color: theme.text }]}>Compartir todo</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          
          {feedbackMessage ? (
            <View style={[styles.feedbackContainer, { backgroundColor: theme.success }]}>
              <Text style={styles.feedbackText}>{feedbackMessage}</Text>
            </View>
          ) : null}

        </ScrollView>
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safe: { 
    flex: 1
  },
  container: { 
    flex: 1 
  },
  contentContainer: { 
    padding: 20 
  },
  headerRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start', 
    marginBottom: 16,
    marginTop: 20
  },
  title: { 
    fontSize: 28, 
    fontWeight: '700', 
    marginBottom: 2
  },
  subtitle: { 
    fontSize: 14, 
    marginBottom: 16
  },
  label: { 
    fontSize: 16, 
    marginBottom: 8
  },
  card: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    marginBottom: 16
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.select({ ios: 14, android: 10 }),
    fontSize: 18,
    marginBottom: 16,
    borderWidth: 1
  },
  discountRow: { 
    flexDirection: 'row', 
    gap: 10,
    marginBottom: 16
  },
  discountBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1
  },
  discountText: { 
    fontWeight: '600'
  },
  actionRow: { 
    flexDirection: 'row', 
    gap: 12
  },
  btn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  btnPrimaryText: { 
    fontSize: 16, 
    fontWeight: '700'
  },
  btnSecondaryText: { 
    fontSize: 16, 
    fontWeight: '700'
  },
  btnLightText: { 
    fontSize: 14, 
    fontWeight: '700'
  },
  resultsWrapper: { 
    marginTop: 20 
  },
  sectionTitle: { 
    fontSize: 18, 
    fontWeight: '700', 
    marginBottom: 10
  },
  resultCard: {
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    borderLeftWidth: 4
  },
  resultRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center' 
  },
  resultLabel: { 
    fontSize: 14
  },
  resultValue: { 
    fontSize: 20, 
    fontWeight: '800', 
    marginTop: 4
  },
  shareButton: { 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 8
  },
  shareButtonText: { 
    fontSize: 12, 
    fontWeight: '700'
  },
  copyButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center'
  },
  copyIcon: {
    fontSize: 16
  },
  shareRow: { 
    flexDirection: 'row', 
    gap: 12, 
    marginTop: 8 
  },
  feedbackContainer: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center'
  },
  feedbackText: {
    color: 'white',
    fontWeight: '600'
  },
  footer: { 
    textAlign: 'center', 
    marginTop: 24, 
    marginBottom: 10
  },
  themeToggle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1
  },
  themeIcon: {
    fontSize: 20
  }
});
