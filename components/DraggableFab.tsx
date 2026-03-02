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

const FAB_SIZE = 68;
const DRAG_THRESHOLD = 6;
const FAB_STORAGE_KEY = "@simplrr_fab_position";

interface DraggableFabProps {
  onPress: () => void;
  bottomOffset: number;
}

export function DraggableFab({ onPress, bottomOffset }: DraggableFabProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const pan = useRef(new Animated.ValueXY()).current;
  const isDragging = useRef(false);
  const hasDragged = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const lastPos = useRef({ x: 0, y: 0 });
  const scale = useRef(new Animated.Value(1)).current;
  const positionLoaded = useRef(false);

  const defaultX = screenWidth - FAB_SIZE - 24;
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
        } catch {
          pan.setValue({ x: defaultX, y: defaultY });
          lastPos.current = { x: defaultX, y: defaultY };
        }
      } else {
        pan.setValue({ x: defaultX, y: defaultY });
        lastPos.current = { x: defaultX, y: defaultY };
      }
      positionLoaded.current = true;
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
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > DRAG_THRESHOLD || Math.abs(gs.dy) > DRAG_THRESHOLD,

      onPanResponderGrant: () => {
        isDragging.current = false;
        hasDragged.current = false;
        startPos.current = { ...lastPos.current };

        Animated.spring(scale, {
          toValue: 0.93,
          useNativeDriver: false,
          speed: 30,
        }).start();
      },

      onPanResponderMove: (_, gs) => {
        const totalMove = Math.abs(gs.dx) + Math.abs(gs.dy);

        if (!isDragging.current && totalMove > DRAG_THRESHOLD) {
          isDragging.current = true;
          hasDragged.current = true;
          if (Platform.OS !== "web") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          Animated.spring(scale, {
            toValue: 1.08,
            useNativeDriver: false,
            speed: 30,
          }).start();
        }

        if (isDragging.current) {
          const newX = Math.max(
            8,
            Math.min(startPos.current.x + gs.dx, screenWidth - FAB_SIZE - 8)
          );
          const newY = Math.max(
            60,
            Math.min(startPos.current.y + gs.dy, screenHeight - FAB_SIZE - 8)
          );
          pan.setValue({ x: newX, y: newY });
          lastPos.current = { x: newX, y: newY };
        }
      },

      onPanResponderRelease: (_, gs) => {
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: false,
          speed: 30,
          bounciness: 8,
        }).start();

        if (isDragging.current) {
          isDragging.current = false;
          AsyncStorage.setItem(FAB_STORAGE_KEY, JSON.stringify(lastPos.current));
        } else if (Math.abs(gs.dx) < DRAG_THRESHOLD && Math.abs(gs.dy) < DRAG_THRESHOLD) {
          onPress();
        }
      },

      onPanResponderTerminate: () => {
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
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.45,
        shadowRadius: 16,
        elevation: 14,
        transform: [{ scale }],
        zIndex: 999,
      }}
    >
      <Ionicons name="add" size={34} color="#FFFFFF" />
    </Animated.View>
  );
}
