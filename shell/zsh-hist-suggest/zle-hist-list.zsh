# zsh 5.7.1+; source this file in an interactive shell.
# Display belongs to ZLE: no terminal writes and no history-file writes.

zmodload zsh/parameter || return 1
autoload -Uz add-zle-hook-widget

typeset -ga _hist_hits=() _hist_own_highlights=()
typeset -g _hist_query='' _hist_last_buffer='' _hist_mode=idle
typeset -gi _hist_sel=0 _hist_query_cursor=0 _hist_suppress=0

# Colours: zsh accepts names (red), 256-colour numbers (fg=236) and truecolor
# hex (bg=#3a3a3a).  Override these four before sourcing to restyle.
typeset -g _hist_match_style=${_hist_match_style:-'fg=yellow,bold,underline'}
typeset -g _hist_selected_match_style=${_hist_selected_match_style:-'fg=yellow,bg=#3a3a3a,bold,underline'}
typeset -g _hist_selected_style=${_hist_selected_style:-'fg=white,bg=#3a3a3a,bold'}
typeset -ga _hist_own_styles=()

# A bare Esc prefixes every escape sequence (arrows, etc.), so zle waits
# KEYTIMEOUT before dispatching it; the default 40 (400ms) makes Esc feel
# laggy. Lower the default only: an explicit user value is respected.
if (( KEYTIMEOUT == 40 )); then
  KEYTIMEOUT=5
fi

_hist_clear_display() {
  emulate -L zsh
  local entry style lstyle
  local -A owned
  local -a keep fields own_lc
  _hist_own_styles=("$_hist_match_style" "$_hist_selected_match_style" "$_hist_selected_style")
  # zsh canonicalises styles stored in region_highlight (e.g. #RRGGBB hex is
  # lower-cased: fg=#56B5C1 -> fg=#56b5c1), and (Ie) matching is case-sensitive,
  # so compare lower-cased signatures.
  own_lc=("${(@L)_hist_own_styles}")
  for entry in "${_hist_own_highlights[@]}"; do owned[$entry]=1; done
  for entry in "${region_highlight[@]}"; do
    # zsh 5.7 adjusts region offsets when BUFFER changes, before this hook runs.
    # Our private style signatures still identify those shifted stale spans.
    fields=(${=entry})
    style=${fields[-1]}
    lstyle=${(L)style}
    (( ${own_lc[(Ie)$lstyle]} )) && continue
    # Fallback: everything past BUFFER is POSTDISPLAY, which only we paint.
    # Survives any further style canonicalisation by zsh.
    (( fields[1] > ${#BUFFER} )) && continue
    (( ${+owned[$entry]} )) || keep+=("$entry")
  done
  region_highlight=("${keep[@]}")
  _hist_own_highlights=()
  POSTDISPLAY=''
  return 0
}

_hist_reset() {
  emulate -L zsh
  _hist_clear_display
  _hist_hits=()
  _hist_sel=0
  _hist_query=''
  _hist_query_cursor=0
  _hist_last_buffer=$BUFFER
  _hist_mode=idle
  return 0
}

# zsh/parameter scans history newest first, including non-contiguous event IDs.
# Pattern matching and initial duplicate removal run in zsh's native code.
_hist_match() {
  emulate -L zsh
  setopt extendedglob
  local input=$1 pat=${(b)1} line key
  local -a candidates primary
  local -A seen
  _hist_hits=()
  [[ -n $input && $input != *$'\n'* ]] || return 0
  candidates=("${(@uM)history:#(#i)*${~pat}*}")
  primary=("${(@M)candidates:#(#i)${~pat}*}")
  # The first pass visits prefixes; the second fills unused slots from all hits.
  for line in "${primary[@]}" "${candidates[@]}"; do
    [[ $line == *$'\n'* ]] && continue
    line=${line%%[[:space:]]#}
    (( ${#line} > ${#input} )) || continue
    key=${(L)line}
    (( ${+seen[$key]} )) && continue
    seen[$key]=1
    _hist_hits+=("$line")
    (( ${#_hist_hits} == 10 )) && break
  done
  return 0
}

_hist_render() {
  emulate -L zsh
  setopt extendedglob
  _hist_clear_display
  (( ${#_hist_hits} )) || return 0
  local pat=${(b)_hist_query} line pre shown char marker style row rest first_word tail blanks
  local -i idx=0 start end match_start match_end
  local -i width=$(( COLUMNS > 8 ? COLUMNS - 3 : 5 )) cells cw pos cut
  local -a rows
  for line in "${_hist_hits[@]}"; do
    (( ++idx ))
    # Render controls as inert printable characters; never emit terminal codes.
    line=${line//[[:cntrl:]]/?}
    pre=${line%%(#i)${~pat}*}
    match_start=${#pre}
    cut=0
    if (( match_start > width / 2 )); then
      cut=$(( match_start - width / 3 ))
      # Snap the cut forward to a word boundary so the row does not start
      # mid-token (e.g. "...x_tokens" or "...-01-01"). Skipped when the cut
      # already lands on a boundary, and never past the match itself.
      rest=${line[$((cut + 1)),-1]}
      first_word=${rest%%[[:space:]]*}
      if (( ${#first_word} < ${#rest} )); then
        if (( ! ${#first_word} )) || [[ ${line[$cut]} != [[:space:]] ]]; then
          tail=${rest[${#first_word} + 1,-1]}
          blanks=${tail%%[^[:space:]]*}
          (( cut + ${#first_word} + ${#blanks} < match_start )) && cut=$(( cut + ${#first_word} + ${#blanks} ))
        fi
      fi
      line="...${line[$((cut + 1)),-1]}"
      match_start=$(( match_start - cut + 1 ))
    fi
    shown='' cells=0
    for (( pos=1; pos<=${#line}; ++pos )); do
      char=${line[$pos]}
      cw=${(m)#char}
      (( cells + cw <= width )) || break
      shown+=$char
      (( cells += cw ))
    done
    if (( pos <= ${#line} && ${#shown} )); then
      shown="${shown[1,-4]}..."
    fi
    marker='  '
    (( idx == _hist_sel )) && marker='> '
    rows+=("$marker$shown")
  done

  POSTDISPLAY=$'\n'"${(F)rows}"

  # Offsets are derived from the very string just assigned to POSTDISPLAY, so a
  # row can never disagree with the text it is painted on.
  start=$(( ${#BUFFER} + 1 ))
  idx=0
  for row in "${rows[@]}"; do
    (( ++idx ))
    end=$(( start + ${#row} ))
    pre=${row[3,-1]}
    pre=${pre%%(#i)${~pat}*}
    match_start=$(( start + 2 + ${#pre} ))
    match_end=$(( match_start + ${#_hist_query} ))
    (( match_end > end )) && match_end=$end
    if (( idx == _hist_sel )); then
      # Separate spans keep the background while the match changes foreground.
      _hist_own_highlights+=("$start $match_start $_hist_selected_style")
      style=$_hist_selected_match_style
      (( match_end < end )) && _hist_own_highlights+=("$match_end $end $_hist_selected_style")
    else
      style=$_hist_match_style
    fi
    (( match_start < match_end )) && _hist_own_highlights+=("$match_start $match_end $style")
    start=$(( end + 1 ))
  done
  region_highlight+=("${_hist_own_highlights[@]}")
  return 0
}

_hist_list_preview() {
  emulate -L zsh
  if (( _hist_suppress )); then
    _hist_last_buffer=$BUFFER
    _hist_clear_display
    return 0
  fi
  if [[ $BUFFER != $_hist_last_buffer ]]; then
    _hist_last_buffer=$BUFFER
    _hist_query=$BUFFER
    _hist_query_cursor=$CURSOR
    _hist_sel=0
    _hist_mode=query
    _hist_match "$_hist_query"
  fi
  if [[ $_hist_mode == query ]]; then
    _hist_render
  else
    _hist_clear_display
  fi
  return 0
}

_hist_history_set() {
  emulate -L zsh
  _hist_reset
  _hist_mode=recall
  return 0
}

_hist_move() {
  emulate -L zsh
  local -i direction=$1 total=${#_hist_hits}
  if [[ $_hist_mode != query ]] || (( !total )); then
    _hist_reset
    _hist_mode=recall
    if (( direction < 0 )); then
      zle _hist_original_up
    else
      zle _hist_original_down
    fi
    _hist_last_buffer=$BUFFER
    return 0
  fi
  # Preserve the draft cursor at the moment navigation begins.
  (( _hist_sel == 0 )) && _hist_query_cursor=$CURSOR
  # Original draft is virtual item zero; arrows cycle through it as PSReadLine does.
  (( _hist_sel = (_hist_sel + direction + total + 1) % (total + 1) ))
  if (( _hist_sel )); then
    BUFFER=${_hist_hits[$_hist_sel]}
    CURSOR=${#BUFFER}
  else
    BUFFER=$_hist_query
    CURSOR=$_hist_query_cursor
  fi
  _hist_last_buffer=$BUFFER
  _hist_render
  return 0
}
_hist_up() { _hist_move -1 }
_hist_down() { _hist_move 1 }

_hist_escape() {
  emulate -L zsh
  if [[ $_hist_mode == query ]]; then
    BUFFER=$_hist_query
    CURSOR=$_hist_query_cursor
  fi
  _hist_reset
  _hist_mode=dismissed
  return 0
}

# Hide the suggestion pane, then invoke the exact completion widget Tab had.
_hist_tab() {
  emulate -L zsh
  local ret=0
  _hist_suppress=1
  _hist_clear_display
  _hist_hits=()
  _hist_sel=0
  _hist_mode=dismissed
  _hist_last_buffer=$BUFFER
  zle _hist_original_tab
  ret=$?
  _hist_suppress=0
  _hist_last_buffer=$BUFFER
  _hist_mode=dismissed
  return $ret
}

# Re-sourcing replaces code without accumulating hooks or wrapping ourselves.
if (( ! ${+widgets[_hist_original_up]} )); then
  zle -A .up-line-or-history _hist_original_up
  zle -A .down-line-or-history _hist_original_down
fi
if (( ! ${+widgets[_hist_original_tab]} )); then
  () {
    local tab_spec tab_widget
    tab_spec=$(bindkey -M main '^I')
    tab_widget=${tab_spec##* }
    [[ -n $tab_widget ]] || return 1
    zle -A "$tab_widget" _hist_original_tab
  } || return 1
fi
zle -N _hist_up
zle -N _hist_down
zle -N _hist_escape
zle -N _hist_tab
bindkey '^[[A' _hist_up
bindkey '^[[B' _hist_down
bindkey '^[OA' _hist_up
bindkey '^[OB' _hist_down
bindkey '^[' _hist_escape
bindkey -M main '^I' _hist_tab
add-zle-hook-widget -d line-pre-redraw _hist_list_preview
add-zle-hook-widget line-init _hist_reset
add-zle-hook-widget line-finish _hist_reset
add-zle-hook-widget history-line-set _hist_history_set
add-zle-hook-widget line-pre-redraw _hist_list_preview
