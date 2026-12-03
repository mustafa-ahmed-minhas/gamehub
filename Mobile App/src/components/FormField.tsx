import Ionicons from '@expo/vector-icons/Ionicons';
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
} from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { colors, fonts, radii, sizes, spacing } from '../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

type FormFieldProps = {
  label: string;
  icon: IconName;
  value: string;
  onChangeText: (value: string) => void;
  secure?: boolean;
  error?: string;
} & Pick<
  TextInputProps,
  | 'autoCapitalize'
  | 'autoComplete'
  | 'keyboardType'
  | 'onSubmitEditing'
  | 'returnKeyType'
  | 'textContentType'
>;

export const FormField = forwardRef<TextInputInstance, FormFieldProps>(function FormField(
  {
    label,
    icon,
    value,
    onChangeText,
    secure = false,
    error,
    autoCapitalize = 'none',
    autoComplete,
    keyboardType,
    onSubmitEditing,
    returnKeyType,
    textContentType,
  },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const float = useRef(new Animated.Value(value ? 1 : 0)).current;
  const floated = focused || value.length > 0;

  useEffect(() => {
    Animated.timing(float, {
      toValue: floated ? 1 : 0,
      duration: 160,
      useNativeDriver: false,
    }).start();
  }, [float, floated]);

  const labelTop = float.interpolate({
    inputRange: [0, 1],
    outputRange: [19, 8],
  });
  const labelSize = float.interpolate({
    inputRange: [0, 1],
    outputRange: [15, 10],
  });

  return (
    <View>
      <View
        style={[
          styles.field,
          focused && styles.fieldFocused,
          error ? styles.fieldInvalid : null,
        ]}
      >
        <Ionicons
          name={icon}
          size={19}
          color={focused ? colors.goldSoft : colors.textMuted}
        />

        <Animated.Text
          pointerEvents="none"
          style={[
            styles.label,
            {
              color: focused ? colors.goldSoft : colors.textMuted,
              fontSize: labelSize,
              top: labelTop,
            },
          ]}
        >
          {label}
        </Animated.Text>

        <TextInput
          ref={ref}
          accessibilityLabel={label}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          keyboardType={keyboardType}
          onBlur={() => setFocused(false)}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          secureTextEntry={secure && !revealed}
          selectionColor={colors.gold}
          style={styles.input}
          textContentType={textContentType}
          value={value}
        />

        {secure ? (
          <Pressable
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => setRevealed((current) => !current)}
            style={styles.trailing}
          >
            <Ionicons
              name={revealed ? 'eye-off-outline' : 'eye-outline'}
              size={19}
              color={revealed ? colors.goldSoft : colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  field: {
    alignItems: 'center',
    backgroundColor: colors.fieldBackground,
    borderColor: colors.fieldBorder,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    height: sizes.fieldHeight,
    paddingHorizontal: spacing.lg,
  },
  fieldFocused: {
    backgroundColor: colors.fieldBackgroundFocused,
    borderColor: 'rgba(214, 169, 80, 0.78)',
  },
  fieldInvalid: {
    borderColor: colors.dangerBorder,
  },
  label: {
    fontFamily: fonts.bodyBold,
    left: 47,
    position: 'absolute',
  },
  input: {
    color: colors.textPrimary,
    flex: 1,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    height: '100%',
    minWidth: 0,
    paddingBottom: 5,
    paddingLeft: spacing.md,
    paddingTop: 20,
  },
  trailing: {
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  error: {
    color: colors.danger,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    marginTop: spacing.xs,
  },
});