import { render } from 'preact';
import { App } from './ui';
import './ui/styles.css';
import './ui/kit/kit.css';
import './ui/menu/nav.css';
import './ui/menu/covers.css';
import './ui/menu/screens.css';
import './ui/tuner/tuner.css';
import './ui/practice/practice.css';
import './ui/forms.css';

render(<App />, document.getElementById('app')!);
