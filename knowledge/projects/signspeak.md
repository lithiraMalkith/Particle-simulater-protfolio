# SignSpeak

## Machine learning model training, modification and fine-tuning

Lithira’s SignSpeak research adapted the classification head of the pretrained MERaLiON emotion model to recognize four emotions in Sinhala speech. Speech transcription uses Faster Whisper Medium with an existing Sinhala LoRA adapter. The research does not establish that Lithira trained the Whisper adapter himself.

## Research role and personal contribution

SignSpeak was a group research project at SLIIT. Lithira’s component converted Sinhala speech into signing on a 3D avatar. He worked on speech processing, acoustic emotion recognition and how emotion changes the timing and posture of the avatar.

## Research classifier selection and emotion experiments

The research compared SVM baselines, speech encoders and classifier heads. It selected a Sinhala-adapted MERaLiON head for neutral, happy, sad and angry speech. Experiments also tested denoising and additional training data in Tamil, English, Urdu and Hindi.

## Evaluation dataset, accuracy and validation

The SignSpeak emotion study used 395 acted Sinhala recordings from eight speakers. Each development fold excluded one speaker from training and epoch selection. The recordings were reused during development. The final refit has no independent test accuracy.

## Processing speed, latency and response time

With emotion enabled, 27 warm backend requests on a Tesla T4 averaged 483.41 ms. The 95th percentile was 541.41 ms and 18 of 27 finished within 500 ms. The measurement excludes recording, startup, network time and avatar rendering.

## Rendering performance and FPS benchmark

The avatar averaged 70.14 FPS across eight desktop rendering conditions on an RX 6700 XT at pixel ratio 1. The tests combined four emotion styles with two canvas sizes. Mobile frame rates remain unverified.

## Sign comprehension and avatar review pilot

One reviewer identified the manually selected emotion style in 50 of 50 avatar presentations and marked 47 of 50 signs understandable. Those judgments cover a visual pilot only. They cannot establish speech classifier accuracy or comprehension across the Deaf community.

## Limitations and next steps

Unregistered word forms, phrase boundaries and noisy speech can lead to missing or incorrect signs. Future evaluation needs fresh speakers, more Deaf reviewers and a wider range of devices.

## Public notebook algorithms and scikit-learn

The public scikit-learn notebook compares an RBF support vector machine, a random forest and logistic regression. It picks the fastest candidate within one percentage point of the best macro F1 score and saves it in emotion_clf.joblib. The viva describes a separate MERaLiON research model.

## Recording script and data collection

The recording script repeats 20 Sinhala sentences in neutral, happy, sad and angry voices so a classifier can learn delivery with the words held constant. The contribution flow stores clips in Cloudinary and metadata in MongoDB. The script size is not a count of collected recordings. UrduSER is optional and disabled by default.

## Audio preprocessing and feature extraction

The public classifier notebook and its inference code share a 16 kHz audio feature extractor. It computes statistics for pitch, energy, timing and spectral features including MFCCs.

## Whisper transcription adapter and speech recognition

The public backend notebook loads openai/whisper-medium and the published SPEAK-ASR/whisper-si-exp-10-medium-all adapter. PEFT merges the adapter into the base model for Sinhala transcription. This does not show that Lithira fine-tuned Whisper himself.

## Backend architecture and audio pipeline

In the research prototype, a Python FastAPI backend runs Faster Whisper transcription and MERaLiON emotion recognition in parallel. Sinling tokenizes the transcript. The browser matches tokens to registered signs and plays cached clips on a 3D signing avatar.

## Libraries, frameworks and technology stack

SignSpeak uses Next.js for the web interface, React Three Fiber and Three.js for animation, MongoDB for the sign dictionary and Python with FastAPI for speech processing.

## Deployment and demo

SignSpeak has a hosted web demo. The research prototype used a separate GPU backend. Its current availability and the exact model running behind the demo are unconfirmed.

## Inference fallback and emotion prediction

The notebook backend can load the saved emotion classifier when its file is present. Without the file it falls back to a pretrained English wav2vec2 emotion model. The code alone cannot identify which path is running in a live notebook.

## Gloss translation dictionary and unknown words

A gloss is a label for a sign. The app looks up Sinhala tokens against a MongoDB dictionary using exact matches, stem variants, phonetic keys and constrained fuzzy matching. The neural text-to-gloss matcher is a stub. The emotion classifier does not translate words into signs.

## Avatar animation and gesture transitions

React Three Fiber and Three.js render the signing avatar. It plays cached JSON clips with quaternion rotations on a shared FBX skeleton. Emotion can change playback speed, torso lean, head tilt and shoulder posture.

## Engineering challenge and optimization

Exact word lookup could miss inflected Sinhala words. Moving matching into the app lets it try stems and sound-alike spellings against one editable dictionary. The notebooks also share audio feature code to reduce mismatches between training and inference.

## Sources

Lithira’s October 2026 SignSpeak viva, slides 1–7, 16, 18–23 and speaker notes cover his component, model adaptation and evaluation. Slides 8–12 report latency and rendering. Slides 24–26 cover the visual pilot. Slides 29 and 33 describe limitations. Conflicting speech accuracy, word error and gloss scores are excluded.

[Reviewed revision](https://github.com/lithiraMalkith/Sign-Detector/tree/3081a9453319bf56c7df7995adc57df9a6fd995b)

- [Training and evaluation](https://github.com/lithiraMalkith/Sign-Detector/blob/3081a9453319bf56c7df7995adc57df9a6fd995b/notebook-integration/EmotionClassifier.ipynb)
- [Speech and inference](https://github.com/lithiraMalkith/Sign-Detector/blob/3081a9453319bf56c7df7995adc57df9a6fd995b/notebook-integration/WhishperBackend.ipynb)
- Audio features and data collection in `notebook-integration/_shared_features.py`, `lib/data/recordingScript.ts`, `app/api/contribute/route.ts` and `app/api/contribute/export/route.ts`.
- Translation in `app/api/stt/route.ts`, `app/api/gloss/predict/route.ts`, `lib/nlp/matchers/sinhalaMatcher.ts` and `lib/nlp/matchers/mlMatcher.stub.ts`.
- Rendering in `components/three/SignAvatar.tsx` and `components/three/PostureRig.tsx`.
