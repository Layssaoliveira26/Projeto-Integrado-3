import { useState, useEffect, useRef, useCallback } from "react";
import {
  Dimensions,
  PixelRatio,
  useWindowDimensions,
  Keyboard,
  Platform,
  UIManager,
  findNodeHandle,
} from "react-native";

const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

export const isTabletDevice = (width = Dimensions.get("window").width, height = Dimensions.get("window").height) => {
  const menorDimensao = Math.min(width, height);
  return menorDimensao >= 600;
};

export const isSmallPhone = (width = Dimensions.get("window").width) => {
  return width <= 360;
};

export const getEffectiveWidth = () => {
  const currentWidth = Dimensions.get("window").width || BASE_WIDTH;
  // Em tablets, permitimos uma escala moderadamente maior para harmonizar com a tela
  if (isTabletDevice(currentWidth)) {
    return Math.min(currentWidth * 0.65, 560);
  }
  return Math.min(Math.max(currentWidth, 320), 480);
};

export const getEffectiveHeight = () => {
  const currentHeight = Dimensions.get("window").height || BASE_HEIGHT;
  return Math.min(Math.max(currentHeight, 568), 920);
};

export const scale = (size) => {
  return (getEffectiveWidth() / BASE_WIDTH) * size;
};

export const verticalScale = (size) => {
  return (getEffectiveHeight() / BASE_HEIGHT) * size;
};

export const moderateScale = (size, factor = 0.5) => {
  return size + (scale(size) - size) * factor;
};

export const rem = (multiplier = 1) => {
  const scaled = moderateScale(multiplier * 16, 0.4);
  return Math.round(PixelRatio.roundToNearestPixel(scaled));
};

export const useResponsiveLayout = () => {
  const { width, height } = useWindowDimensions();
  const isTablet = isTabletDevice(width, height);
  const isSmall = isSmallPhone(width);
  const isLandscape = width > height;

  return {
    width,
    height,
    isTablet,
    isSmallDevice: isSmall,
    isLandscape,
    contentMaxWidth: isTablet ? 680 : "100%",
    cardAuthMaxWidth: isTablet ? 480 : 400,
  };
};

export const useKeyboardPadding = (basePadding = 36, extraOffset = 24) => {
  const [padding, setPadding] = useState(basePadding);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const onShow = () => {
      // Folga extra no fundo do ScrollView para garantir espaço rolável suficiente
      // acima do teclado mesmo em dispositivos Android 15/16 edge-to-edge e campos multiline.
      setPadding(basePadding + Math.max(extraOffset, 120));
    };

    const onHide = () => {
      setPadding(basePadding);
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);

    return () => {
      subShow?.remove?.();
      subHide?.remove?.();
    };
  }, [basePadding, extraOffset]);

  return padding;
};

export const useKeyboardScroll = (scrollViewRef) => {
  const pendingTargetRef = useRef(null);
  const currentScrollYRef = useRef(0);
  const keyboardTopRef = useRef(0);
  const timersRef = useRef([]);

  const limparTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const executarScroll = useCallback(
    (target) => {
      const scrollView = scrollViewRef?.current;
      if (!scrollView || target == null) return;

      if (target === "end") {
        scrollView.scrollToEnd({ animated: true });
        return;
      }

      if (typeof target === "number") {
        scrollView.scrollTo({ y: target, animated: true });
        return;
      }

      if (typeof target === "object") {
        const { node, fallbackY, margemExtra = 32 } = target;
        const keyboardTop = keyboardTopRef.current;

        const aplicarFallback = () => {
          if (fallbackY === "end") {
            scrollView.scrollToEnd({ animated: true });
          } else if (typeof fallbackY === "number") {
            scrollView.scrollTo({ y: fallbackY, animated: true });
          }
        };

        const medirNode = (alvo, cb) => {
          if (!alvo) return cb(null);
          if (typeof alvo.measureInWindow === "function") {
            alvo.measureInWindow((x, y, w, h) => cb({ x, y, w, h }));
            return;
          }
          const handle = typeof alvo === "number" ? alvo : findNodeHandle(alvo);
          if (handle && UIManager?.measureInWindow) {
            UIManager.measureInWindow(handle, (x, y, w, h) => cb({ x, y, w, h }));
            return;
          }
          cb(null);
        };

        medirNode(node, (inputRect) => {
          if (
            !inputRect ||
            typeof inputRect.y !== "number" ||
            typeof inputRect.h !== "number" ||
            inputRect.h <= 0
          ) {
            aplicarFallback();
            return;
          }

          medirNode(scrollView, (svRect) => {
            const svBottom =
              svRect && typeof svRect.y === "number" && svRect.h > 0
                ? svRect.y + svRect.h
                : 0;
            const limiteInferior =
              svBottom > 0 && keyboardTop > 0
                ? Math.min(svBottom, keyboardTop)
                : svBottom > 0
                  ? svBottom
                  : keyboardTop;

            if (!limiteInferior || limiteInferior <= 0) {
              aplicarFallback();
              return;
            }

            const inputBottom = inputRect.y + inputRect.h;
            const desiredBottom = limiteInferior - margemExtra;

            if (inputBottom > desiredBottom) {
              const delta = inputBottom - desiredBottom;
              const nextY = Math.max(0, currentScrollYRef.current + delta);
              scrollView.scrollTo({ y: nextY, animated: true });
            } else if (svRect && inputRect.y < svRect.y + 16 && currentScrollYRef.current > 0) {
              const nextY = Math.max(0, currentScrollYRef.current - (svRect.y + 16 - inputRect.y));
              scrollView.scrollTo({ y: nextY, animated: true });
            }
          });
        });
        return;
      }
    },
    [scrollViewRef],
  );

  const agendarScroll = useCallback(
    (target) => {
      pendingTargetRef.current = target;
      limparTimers();
      executarScroll(target);
      timersRef.current.push(
        setTimeout(() => executarScroll(pendingTargetRef.current), 180),
        setTimeout(() => executarScroll(pendingTargetRef.current), 360),
      );
    },
    [executarScroll, limparTimers],
  );

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const subShow = Keyboard.addListener(showEvent, (e) => {
      const windowHeight = Dimensions.get("window").height || BASE_HEIGHT;
      const kbHeight = e?.endCoordinates?.height || 0;
      const screenY = e?.endCoordinates?.screenY;
      keyboardTopRef.current =
        typeof screenY === "number" && screenY > 0 && screenY < windowHeight
          ? screenY
          : kbHeight > 0
            ? windowHeight - kbHeight
            : windowHeight * 0.58;

      if (pendingTargetRef.current == null) return;
      limparTimers();
      timersRef.current.push(
        setTimeout(() => executarScroll(pendingTargetRef.current), 90),
        setTimeout(() => executarScroll(pendingTargetRef.current), 260),
      );
    });

    const subHide = Keyboard.addListener(hideEvent, () => {
      keyboardTopRef.current = 0;
      pendingTargetRef.current = null;
      limparTimers();
    });

    return () => {
      limparTimers();
      subShow?.remove?.();
      subHide?.remove?.();
    };
  }, [executarScroll, limparTimers]);

  const onScroll = useCallback((e) => {
    const y = e?.nativeEvent?.contentOffset?.y;
    if (typeof y === "number") {
      currentScrollYRef.current = y;
    }
  }, []);

  const scrollToY = useCallback((y) => agendarScroll(y), [agendarScroll]);
  const scrollToEnd = useCallback(() => agendarScroll("end"), [agendarScroll]);
  const scrollToInput = useCallback(
    (focusEvent, fallbackY, margemExtra = 36) => {
      const node = focusEvent?.target || null;
      agendarScroll({ node, fallbackY, margemExtra });
    },
    [agendarScroll],
  );

  return { scrollToY, scrollToEnd, scrollToInput, onScroll };
};

export default {
  scale,
  verticalScale,
  moderateScale,
  rem,
  getEffectiveWidth,
  getEffectiveHeight,
  isTabletDevice,
  isSmallPhone,
  useResponsiveLayout,
  useKeyboardPadding,
  useKeyboardScroll,
};

