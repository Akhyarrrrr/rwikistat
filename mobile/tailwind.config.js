// Same palette as the web app (frontend/app/globals.css); JS code reads it from lib/colors.json too.
const colors = require('./lib/colors.json');

module.exports = {
  content: ['./app/**/*.tsx', './components/**/*.tsx'],
  presets: [require('nativewind/preset')],
  theme: {
    colors: { ...colors, transparent: 'transparent' },
    fontFamily: {
      // React Native needs one font file per weight, so weights are separate families.
      poppins: ['Poppins-Regular'],
      'poppins-semibold': ['Poppins-SemiBold'],
      'poppins-bold': ['Poppins-Bold'],
    },
  },
};
