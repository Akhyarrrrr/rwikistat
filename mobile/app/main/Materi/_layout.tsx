import React from "react";
import { Stack } from "expo-router";

const HomeLayout = () => {
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: true,
        }}
      />
    </>
  );
};

export default HomeLayout;
