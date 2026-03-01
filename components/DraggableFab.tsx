import React, { useRef, useEffect } from "react";
import {
  Animated,
  PanResponder,
  Platform,
  useWindowDimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

const FAB_SIZE = 56;
const FAB_STORAGE_KEY = "@simplrr_fab_position";

interface DraggableFabProps {
  onPress: () => void;
  bottomOffset: number;
}

export function DraggableFab({ onPress, bottomOffset }: DraggableFabProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const pan = useRef(new Animated.ValueXY()).current;
  const isDragging = useRef(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startPos = useRef({ x: 0, y: 0 });
  const lastPos = useRef({ x: 0, y: 0 });
  const scale = useRef(new Animated.Value(1)).current;
  const positionLoaded = useRef(false);

  const defaultX = screenWidth / 2 - FAB_SIZE / 2 + 50;
  const defaultY = screenHeight - bottomOffset - FAB_SIZE;

  useEffect(() => {
    AsyncStorage.getItem(FAB_STORAGE_KEY).then((stored) => {
      if (stored) {
        try {
          const { x, y } = JSON.parse(stored);
          const clampedX = Math.max(8, Math.min(x, screenWidth - FAB_SIZE - 8));
          const clampedY = Math.max(60, Math.min(y, screenHeight - FAB_SIZE - 8));
          pan.setValue({ x: clampedX, y: clampedY });
          lastPos.current = { x: clampedX, y: clampedY };
          positionLoaded.current = true;
        } catch {
          pan.setValue({ x: defaultX, y: defaultY });
          lastPos.current = { x: defaultX, y: defaultY };
          positionLoaded.current = true;
        }
      } else {
        pan.setValue({ x: defaultX, y: defaultY });
        lastPos.current = { x: defaultX, y: defaultY };
        positionLoaded.current = true;
      }
    });
  }, []);

  useEffect(() => {
    if (!positionLoaded.current) {
      pan.setValue({ x: defaultX, y: defaultY });
      lastPos.current = { x: defaultX, y: defaultY };
    }
  }, [screenWidth, screenHeight]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) => {
        return isDragging.current && (Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2);
      },
      onPanResponderGrant: () => {
        startPos.current = { ...lastPos.current };
        longPressTimer.current = setTimeout(() => {
          isDragging.current = true;
          if (Platform.OS !== "web") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          }
          Animated.spring(scale, {
            toValue: 1.15,
            useNativeDriver: false,
          }).start();
        }, 400);
      },
      onPanResponderMove: (_, gs) => {
        if (!isDragging.current) {
          if (Math.abs(gs.dx) > 8 || Math.abs(gs.dy) > 8) {
            if (longPressTimer.current) {
              clearTimeout(longPressTimer.current);
              longPressTimer.current = null;
            }
          }
          return;
        }
        const newX = Math.max(8, Math.min(startPos.current.x + gs.dx, screenWidth - FAB_SIZE - 8));
        const newY = Math.max(60, Math.min(startPos.current.y + gs.dy, screenHeight - FAB_SIZE - 8));
        pan.setValue({ x: newX, y: newY });
        lastPos.current = { x: newX, y: newY };
      },
      onPanResponderRelease: (_, gs) => {
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }

        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: false,
        }).start();

        if (isDragging.current) {
          isDragging.current = false;
          AsyncStorage.setItem(
            FAB_STORAGE_KEY,
            JSON.stringify(lastPos.current)
          );
        } else {
          if (Math.abs(gs.dx) < 8 && Math.abs(gs.dy) < 8) {
            onPress();
          }
        }
      },
      onPanResponderTerminate: () => {
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }
        isDragging.current = false;
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: false,
        }).start();
      },
    })
  ).current;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={{
        position: "absolute",
        left: pan.x,
        top: pan.y,
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: FAB_SIZE / 2,
        backgroundColor: "#0760FB",
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#0760FB",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 12,
        transform: [{ scale }],
        zIndex: 999,
      }}
    >
      <Ionicons name="add" size={28} color="#FFFFFF" />
    </Animated.View>
  );
}
