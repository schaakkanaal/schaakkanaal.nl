//go:build !js || !wasm

package main

import (
	"io"
	"os"
)

// Native builds keep using the normal UCI stdin interface.
func newUCIInput() io.Reader {
	return os.Stdin
}
