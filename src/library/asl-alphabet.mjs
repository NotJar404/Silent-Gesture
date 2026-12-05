export const handshapeFiles = {
  "A": "2/27/Sign_language_A.svg",
  "B": "1/18/Sign_language_B.svg",
  "C": "e/e3/Sign_language_C.svg",
  "D": "0/06/Sign_language_D.svg",
  "E": "c/cd/Sign_language_E.svg",
  "F": "8/8f/Sign_language_F.svg",
  "G": "d/d9/Sign_language_G.svg",
  "H": "9/97/Sign_language_H.svg",
  "I": "1/10/Sign_language_I.svg",
  "J": "b/b1/Sign_language_J.svg",
  "K": "9/97/Sign_language_K.svg",
  "L": "d/d2/Sign_language_L.svg",
  "M": "c/c4/Sign_language_M.svg",
  "N": "e/e6/Sign_language_N.svg",
  "O": "e/e0/Sign_language_O.svg",
  "P": "0/08/Sign_language_P.svg",
  "Q": "3/34/Sign_language_Q.svg",
  "R": "3/3d/Sign_language_R.svg",
  "S": "3/3f/Sign_language_S.svg",
  "T": "1/13/Sign_language_T.svg",
  "U": "7/7c/Sign_language_U.svg",
  "V": "c/ca/Sign_language_V.svg",
  "W": "8/83/Sign_language_W.svg",
  "X": "b/b7/Sign_language_X.svg",
  "Y": "1/1d/Sign_language_Y.svg",
  "Z": "0/0a/Sign_language_Z.svg"
};
export function handshapeUrl(letter) {
  return 'https://upload.wikimedia.org/wikipedia/commons/' + handshapeFiles[letter];
}
