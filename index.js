/**
 * Application entry point for React Native.
 * Registers the root App component.
 */

// 1. Initialise polyfills before anything else
import 'react-native-get-random-values';
const { Buffer } = require('buffer');
global.Buffer = Buffer;

// 2. Import React Native and App
const { AppRegistry } = require('react-native');
const App = require('./App').default;
const { name: appName } = require('./app.json');

AppRegistry.registerComponent(appName, () => App);
